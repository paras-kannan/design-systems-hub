import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, type ElementHandle, type Page } from "playwright";
import validationJson from "./output/component-url-validation.json";
import componentRecipesJson from "./component-capture/component-recipes.json";
import { astroAdapter } from "./component-capture/adapters/astro";
import { storybookAdapter } from "./component-capture/adapters/storybook";
import { spectrumAdapter } from "./component-capture/adapters/spectrum";
import { recoverWithAi } from "./component-capture/core/ai-recovery";
import { captureElementImage } from "./component-capture/core/capture-element";
import { findButtonHandle } from "./component-capture/core/find-button";
import { reviewStatusFor } from "./component-capture/core/score-candidates";
import type { CandidateSummary, CaptureAdapter, Confidence, NavigationDiagnostics, ReviewStatus } from "./component-capture/core/types";
import { withTimeout } from "./component-capture/core/types";

const OUTPUT_DIR = path.join(process.cwd(), "public", "component-previews", "button");
const RESULT_PATH = path.join(process.cwd(), "scripts", "output", "button-screenshot-test.json");
const TEST_SYSTEM_COUNT = 10;
const PER_SYSTEM_DEADLINE_MS = 30000;
const AI_RECOVERY = process.argv.includes("--ai-recovery");
const AI_RECOVERY_SYSTEM_IDS = new Set(["adobe-spectrum", "astro-uxds", "aws-cloudscape-design-system", "braid-design-system", "cedar", "dell-design-system"]);

const ADAPTERS: CaptureAdapter[] = [spectrumAdapter, astroAdapter, storybookAdapter];

type ComponentRecipe = {
  url: string;
  frameSelector: string | null;
  scopeSelector?: string;
  locatorType: "role" | "css";
  role?: "button";
  locatorValue?: string;
  expectedText?: string;
  exact?: boolean;
};

const COMPONENT_RECIPES = componentRecipesJson as Record<string, ComponentRecipe>;

function recipeFor(systemId: string, componentName: string): ComponentRecipe | undefined {
  const componentKey = componentName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return COMPONENT_RECIPES[`${systemId}:${componentKey}`];
}

async function resolveRecipeHandle(
  page: Page,
  recipe: ComponentRecipe,
): Promise<{ handle: ElementHandle<Element>; selector: string; text: string; tagName: string } | null> {
  const frameRoot = recipe.frameSelector
    ? page.locator(recipe.frameSelector).contentFrame()
    : page;
  const root = recipe.scopeSelector ? frameRoot.locator(recipe.scopeSelector) : frameRoot;
  const locator = recipe.locatorType === "role"
    ? root.getByRole(recipe.role ?? "button", {
        name: recipe.expectedText,
        exact: recipe.exact,
      })
    : root.locator(recipe.locatorValue ?? "").filter(
        recipe.expectedText ? { hasText: recipe.expectedText } : {},
      );

  await locator.first().waitFor({ state: "visible", timeout: 10_000 }).catch(() => undefined);
  if (await locator.count() !== 1 || !await locator.isVisible().catch(() => false)) return null;

  const handle = await locator.elementHandle();
  if (!handle) return null;

  const metadata = await handle.evaluate((element) => ({
    text: (element.textContent ?? "").trim(),
    tagName: element.tagName.toLowerCase(),
  }));
  const selector = [
    recipe.frameSelector,
    recipe.scopeSelector,
    `${recipe.locatorType}:${recipe.expectedText ?? recipe.locatorValue ?? ""}`,
  ].filter(Boolean).join(" >> ");

  return { handle, selector, ...metadata };
}

// Dell's default "Overview" tab has no runnable demo - findButtonHandle's
// tab-clicking probe handles this for most layouts, but this query param is
// a safety net in case Dell's tabs don't match the generic role="tab" probe
// (e.g. custom markup).
const COMPONENT_URL_OVERRIDES: Record<string, string> = {
  "dell-design-system": "https://www.delldesignsystem.com/components/button/?tab=Vanilla",
};

type Status = "exact-component-found" | "exact-component-not-found" | "capture-failed" | "load-failed";
type CaptureStatus = "success" | "failed";

type Result = {
  systemId: string;
  systemName: string;
  matchedComponentName: string;
  componentUrl: string;
  screenshotPath: string | null;
  status: Status;
  captureStatus: CaptureStatus;
  reviewStatus: ReviewStatus;
  selectorUsed: string | null;
  selectedButtonText: string | null;
  rawDimensions: { width: number; height: number } | null;
  rawWidth: number | null;
  rawHeight: number | null;
  sourceBackground: string | null;
  backgroundDetection: "detected" | "fallback" | null;
  isInIframe: boolean | null;
  debugCapturePath: string | null;
  demoFound: boolean;
  demoType: string | null;
  candidateCount: number;
  eligibleCandidateCount: number;
  customElementTagNames: string[];
  candidates: CandidateSummary[];
  selectedCandidate: CandidateSummary | null;
  selectedScore: number | null;
  confidence: Confidence | null;
  failureReason: string | null;
  navigation: NavigationDiagnostics;
  aiInvoked: boolean;
  aiCacheHit: boolean;
  aiSelectedCandidateId: string | null;
  aiConfidence: Confidence | null;
  aiReviewImagePath: string | null;
};

function fileKey(systemId: string, matchedComponentName: string): string {
  return `${systemId}--${matchedComponentName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

const CONSENT_DISMISS_TEXT = /^(accept( all)?|allow all|got it|i agree|agree|ok|okay|dismiss|close)$/i;
const CONSENT_CLOSE_SELECTOR = "[class*='cookie' i] [class*='close' i], [class*='consent' i] [class*='close' i], [class*='osano' i] [class*='close' i]";

async function dismissConsentBanners(page: Page) {
  const closeButtons = await withTimeout(page.$$(CONSENT_CLOSE_SELECTOR).catch(() => []), 2000, []);
  for (const handle of closeButtons) {
    if (await withTimeout(handle.isVisible().catch(() => false), 1000, false)) {
      await withTimeout(handle.click({ timeout: 1500 }).catch(() => {}), 2000, undefined);
    }
  }

  for (const frame of page.frames()) {
    const buttons = await withTimeout(frame.$$("button, a[role='button']").catch(() => []), 2000, []);
    for (const handle of buttons) {
      const visible = await withTimeout(handle.isVisible().catch(() => false), 1000, false);
      if (!visible) continue;
      const text = (await withTimeout(handle.innerText().catch(() => ""), 1000, "")).trim();
      if (CONSENT_DISMISS_TEXT.test(text)) {
        await withTimeout(handle.click({ timeout: 1500 }).catch(() => {}), 2000, undefined);
      }
    }
  }
}

async function navigationDiagnostics(page: Page, status: NavigationDiagnostics["navigationStatus"], httpStatus: number | null): Promise<NavigationDiagnostics> {
  return {
    navigationStatus: status,
    httpStatus,
    domContentLoaded: await withTimeout(page.evaluate(() => document.readyState !== "loading").catch(() => false), 3000, false),
    documentTitle: await withTimeout(page.title().catch(() => null), 3000, null),
    bodyTextLength: await withTimeout(page.evaluate(() => document.body?.innerText?.length ?? 0).catch(() => null), 3000, null),
  };
}

async function gotoUsefulPage(page: Page, url: string): Promise<NavigationDiagnostics> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15000 });
      await page.waitForFunction(() => document.body?.innerText?.length > 0, undefined, { timeout: 5000 }).catch(() => undefined);
      return navigationDiagnostics(page, "success", response?.status() ?? null);
    } catch {
      if (attempt === 1) return navigationDiagnostics(page, "failed", null);
    }
  }
  return navigationDiagnostics(page, "failed", null);
}

function adapterFor(url: string, systemId: string): CaptureAdapter | undefined {
  return ADAPTERS.find((adapter) => adapter.matches(url, systemId));
}

function emptySelection() {
  return {
    demoFound: false,
    demoType: null,
    candidateCount: 0,
    eligibleCandidateCount: 0,
    customElementTagNames: [],
    candidates: [],
    selectedCandidate: null,
    selectedScore: null,
    confidence: null,
  };
}

function emptyAi() {
  return {
    aiInvoked: false,
    aiCacheHit: false,
    aiSelectedCandidateId: null,
    aiConfidence: null,
    aiReviewImagePath: null,
  };
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });

  const relationships = (validationJson as { relationships: Array<{ canonicalComponentId: string; relationshipType: string; verified: boolean; systemId: string; systemName: string; matchedComponentName: string; componentUrl: string }> }).relationships;
  const primaryTargets = relationships
    .filter((r) => r.canonicalComponentId === "button" && r.relationshipType === "primary" && r.verified)
    .slice(0, TEST_SYSTEM_COUNT);

  const EXTRA_TARGETS: Array<[string, string]> = [["alibaba-ant-design", "Float button"]];
  const extraTargets = relationships.filter((r) =>
    EXTRA_TARGETS.some(([systemId, name]) => r.systemId === systemId && r.matchedComponentName === name),
  );

  let buttonSystems = [...primaryTargets, ...extraTargets];
  const testIds = process.env.COVER_TEST_IDS?.split(",").map((s) => s.trim());
  if (testIds && testIds.length > 0) {
    buttonSystems = buttonSystems.filter((s) => testIds.includes(s.systemId));
  } else {
    buttonSystems = buttonSystems.slice(0, TEST_SYSTEM_COUNT);
  }
  buttonSystems = buttonSystems.map((s) => {
    const componentUrl = recipeFor(s.systemId, s.matchedComponentName)?.url ?? COMPONENT_URL_OVERRIDES[s.systemId];
    return componentUrl ? { ...s, componentUrl } : s;
  });

  const browser = await chromium.launch();
  const results: Result[] = testIds?.length
    ? await readFile(RESULT_PATH, "utf8")
        .then((contents) => (JSON.parse(contents) as Result[]).filter((result) => !testIds.includes(result.systemId)))
        .catch(() => [])
    : [];

  for (const system of buttonSystems) {
    const startedAt = Date.now();
    console.log(`[${new Date().toISOString()}] Screenshotting ${system.systemId} / ${system.matchedComponentName}...`);
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    page.on("dialog", (dialog) => {
      console.log(`  [dialog] auto-dismissing: ${dialog.type()} - ${dialog.message().slice(0, 80)}`);
      dialog.dismiss().catch(() => {});
    });
    const adapter = adapterFor(system.componentUrl, system.systemId);
    const key = fileKey(system.systemId, system.matchedComponentName);
    const relPath = `component-previews/button/${key}.webp`;
    const absPath = path.join(process.cwd(), "public", relPath);
    const base = {
      systemId: system.systemId,
      systemName: system.systemName,
      matchedComponentName: system.matchedComponentName,
      componentUrl: system.componentUrl,
    };

    const run = async (): Promise<Result> => {
      const navigation = await gotoUsefulPage(page, system.componentUrl);
      if (navigation.navigationStatus === "failed" || (navigation.bodyTextLength ?? 0) === 0) {
        return { ...base, ...emptySelection(), ...emptyAi(), navigation, screenshotPath: null, status: "load-failed", captureStatus: "failed", reviewStatus: "rejected", selectorUsed: null, selectedButtonText: null, rawDimensions: null, rawWidth: null, rawHeight: null, sourceBackground: null, backgroundDetection: null, isInIframe: null, debugCapturePath: null, failureReason: "load-failed" };
      }

      await adapter?.waitFor?.(page);
      await dismissConsentBanners(page);
      const recipe = recipeFor(system.systemId, system.matchedComponentName);
      const recipeMatch = recipe ? await resolveRecipeHandle(page, recipe) : null;
      const found = recipeMatch
        ? {
            handle: recipeMatch.handle,
            selectorUsed: recipeMatch.selector,
            demoFound: true,
            demoType: "saved-recipe",
            candidateCount: 1,
            eligibleCandidateCount: 1,
            customElementTagNames: recipeMatch.tagName.includes("-") ? [recipeMatch.tagName] : [],
            candidates: [{
              text: recipeMatch.text,
              tagName: recipeMatch.tagName,
              role: recipe?.role ?? "",
              score: 100,
              nearbyHeading: null,
              demoRegionId: "saved-recipe",
              demoRegionHeading: null,
              insideDemoRegion: true,
              targetContextScore: 100,
              exclusionReason: null,
              rejectionReasons: [],
            }],
            selectedCandidate: {
              text: recipeMatch.text,
              tagName: recipeMatch.tagName,
              role: recipe?.role ?? "",
              score: 100,
              nearbyHeading: null,
              demoRegionId: "saved-recipe",
              demoRegionHeading: null,
              insideDemoRegion: true,
              targetContextScore: 100,
              exclusionReason: null,
              rejectionReasons: [],
            },
            selectedScore: 100,
            confidence: "high" as const,
            reviewStatus: "auto-approved" as const,
            allCandidates: [],
            failureReason: null,
          }
        : await findButtonHandle(page, adapter);
      const selectionMeta = {
        demoFound: found.demoFound,
        demoType: found.demoType,
        candidateCount: found.candidateCount,
        eligibleCandidateCount: found.eligibleCandidateCount,
        customElementTagNames: found.customElementTagNames,
        candidates: found.candidates,
        selectedCandidate: found.selectedCandidate,
        selectedScore: found.selectedScore,
        confidence: found.confidence,
      };
      const shouldTryAi =
        AI_RECOVERY &&
        AI_RECOVERY_SYSTEM_IDS.has(system.systemId) &&
        found.reviewStatus !== "auto-approved";
      const ai = shouldTryAi
        ? await recoverWithAi({
          page,
          systemId: system.systemId,
          systemName: system.systemName,
          componentId: "button",
          componentUrl: system.componentUrl,
          documentedComponentName: system.matchedComponentName,
          selection: found,
        })
        : null;
      const aiMeta = ai ? {
        aiInvoked: ai.aiInvoked,
        aiCacheHit: ai.aiCacheHit,
        aiSelectedCandidateId: ai.selectedCandidateId,
        aiConfidence: ai.aiConfidence,
        aiReviewImagePath: ai.reviewImagePath,
      } : emptyAi();
      const selectedHandle = ai?.selectedCandidate && ai.aiConfidence !== "low" ? ai.selectedCandidate.handle : found.handle;
      const selectorUsed = ai?.selectedCandidate && ai.aiConfidence !== "low" ? ai.selectedCandidate.selector : found.selectorUsed;

      if (!selectedHandle) {
        return { ...base, ...selectionMeta, ...aiMeta, navigation, screenshotPath: null, status: "exact-component-not-found", captureStatus: "failed", reviewStatus: "rejected", selectorUsed, selectedButtonText: null, rawDimensions: null, rawWidth: null, rawHeight: null, sourceBackground: null, backgroundDetection: null, isInIframe: null, debugCapturePath: null, failureReason: ai?.failureReason ?? found.failureReason };
      }

      const capture = await captureElementImage({ handle: selectedHandle, page, absPath });
      if (capture.status === "failed") {
        return { ...base, ...selectionMeta, ...aiMeta, navigation, ...capture, screenshotPath: null, status: "capture-failed", captureStatus: "failed", reviewStatus: "rejected", selectorUsed, failureReason: ai?.failureReason ?? found.failureReason ?? capture.failureReason };
      }

      const reviewStatus = ai?.aiConfidence === "high"
        ? "ai-approved"
        : ai?.aiConfidence === "medium"
          ? "needs-review"
          : reviewStatusFor(found.confidence, true);
      const publishScreenshot = reviewStatus === "auto-approved" || reviewStatus === "ai-approved";
      return {
        ...base,
        ...selectionMeta,
        ...aiMeta,
        navigation,
        ...capture,
        screenshotPath: publishScreenshot ? `/${relPath}` : null,
        status: publishScreenshot ? "exact-component-found" : "exact-component-not-found",
        captureStatus: "success",
        reviewStatus,
        selectorUsed,
        failureReason: publishScreenshot ? (ai?.failureReason ?? found.failureReason) : "needs-review-not-published",
      };
    };

    try {
      const timedOut = Symbol("timeout");
      const outcome = await Promise.race([
        run(),
        new Promise<typeof timedOut>((resolve) => setTimeout(() => resolve(timedOut), PER_SYSTEM_DEADLINE_MS)),
      ]);
      if (outcome === timedOut) throw new Error(`Timed out after ${PER_SYSTEM_DEADLINE_MS}ms`);
      results.push(outcome);
    } catch (err) {
      console.error(system.systemId, (err as Error).message);
      results.push({ ...base, ...emptySelection(), ...emptyAi(), navigation: await navigationDiagnostics(page, "failed", null), screenshotPath: null, status: "load-failed", captureStatus: "failed", reviewStatus: "rejected", selectorUsed: null, selectedButtonText: null, rawDimensions: null, rawWidth: null, rawHeight: null, sourceBackground: null, backgroundDetection: null, isInIframe: null, debugCapturePath: null, failureReason: "load-failed" });
    } finally {
      await Promise.race([
        page.close({ runBeforeUnload: false }).catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 5000)),
      ]);
    }

    console.log(`  -> done in ${((Date.now() - startedAt) / 1000).toFixed(1)}s (status: ${results[results.length - 1].status})`);
    await writeFile(RESULT_PATH, JSON.stringify(results, null, 2) + "\n");
  }

  await browser.close();
  await writeFile(RESULT_PATH, JSON.stringify(results, null, 2) + "\n");

  const succeeded = results.filter((r) => r.status === "exact-component-found").length;
  console.log(`Wrote ${RESULT_PATH}`);
  console.log(`Successful: ${succeeded}/${results.length}`);
  console.log(`Not found: ${results.filter((r) => r.status === "exact-component-not-found").length}`);
  console.log(`Capture failed: ${results.filter((r) => r.status === "capture-failed").length}`);
  console.log(`Load failed: ${results.filter((r) => r.status === "load-failed").length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
