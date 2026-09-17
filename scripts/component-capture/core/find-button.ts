import type { Page } from "playwright";
import { findDemoRegions } from "./discover-demo";
import { enumerateCandidates } from "./enumerate-candidates";
import { confidenceFor, reviewStatusFor, selectBestCandidate, summarizeCandidate } from "./score-candidates";
import type { ButtonSelection, CaptureAdapter } from "./types";
import { withTimeout } from "./types";

// Some live-demo widgets (e.g. Astro UXDS's "Interactive Example" panel) sit
// below the initial viewport and load lazily - typically via an
// IntersectionObserver watching for scroll position, not just elapsed time.
// Waiting longer (see findDemoRegions' frame-ready wait) doesn't help if the
// demo never starts loading in the first place because it was never
// scrolled into view. Walk the page down and back up before scanning.
async function scrollThroughPage(page: Page, timeoutMs = 5000) {
  await withTimeout(
    page.evaluate(async () => {
      const step = Math.max(window.innerHeight, 400);
      const maxScroll = document.body.scrollHeight;
      const maxSteps = 8;
      let y = 0;
      for (let i = 0; i < maxSteps && y < maxScroll; i++) {
        y += step;
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      window.scrollTo(0, 0);
    }).catch(() => undefined),
    timeoutMs,
    undefined,
  );
}

// Many multi-framework design systems (Dell, and likely others in a large
// batch) put the actual runnable demo behind a tab - "Overview" loads by
// default and has no demo at all; the demo only appears under "Vanilla",
// "React", "Angular", etc. Rather than requiring a hand-verified URL query
// param for every such system, try clicking a plausible content tab
// ourselves when the default view has nothing.
const CONTENT_TAB_PRIORITY = [/^vanilla$/i, /^html$/i, /^web components?$/i, /^css$/i, /^code$/i, /^react$/i, /^angular$/i, /^vue$/i];

async function tryClickingContentTab(page: Page): Promise<boolean> {
  const tabs = await withTimeout(
    page.$$("[role='tab'], [role='tablist'] a, [role='tablist'] button, nav[aria-label*='tab' i] a, nav[aria-label*='tab' i] button").catch(() => []),
    2000,
    [],
  );
  const items: Array<{ handle: (typeof tabs)[number]; text: string }> = [];
  for (const tab of tabs) {
    const text = (await withTimeout(tab.innerText().catch(() => ""), 1000, "")).trim();
    if (text) items.push({ handle: tab, text });
  }
  for (const pattern of CONTENT_TAB_PRIORITY) {
    const match = items.find((item) => pattern.test(item.text));
    if (match) {
      const clicked = await withTimeout(match.handle.click({ timeout: 2000 }).then(() => true).catch(() => false), 2500, false);
      if (clicked) {
        await page.waitForTimeout(1200);
        return true;
      }
    }
  }
  return false;
}

export async function findButtonHandle(page: Page, adapter?: CaptureAdapter): Promise<ButtonSelection> {
  await scrollThroughPage(page);
  let demos = await findDemoRegions(page, adapter);
  if (demos.length === 0) {
    // Nothing found on the first pass - either a demo iframe hadn't been
    // created yet, or a client-rendered SPA (e.g. AWS Cloudscape) hadn't
    // finished mounting its real content. Give it one more bounded chance
    // rather than failing immediately.
    await page.waitForTimeout(2500);
    demos = await findDemoRegions(page, adapter);
  }
  if (demos.length === 0) {
    // Still nothing - try clicking a likely content tab (Vanilla/React/etc)
    // in case the real demo is one tab-click away, like Dell Design System.
    const clickedTab = await tryClickingContentTab(page);
    if (clickedTab) {
      await scrollThroughPage(page);
      demos = await findDemoRegions(page, adapter);
    }
  }
  const candidates = await enumerateCandidates(demos, adapter);
  const { ranked, valid } = selectBestCandidate(candidates);
  const topCandidates = ranked.slice(0, 10).map((candidate, index) => summarizeCandidate(candidate, index));
  const selectedCandidate = valid ? summarizeCandidate(valid) : null;
  const confidence = valid ? confidenceFor(valid.score) : null;
  const customElementTagNames = Array.from(new Set(candidates.map((candidate) => candidate.componentTagName).filter((tag): tag is string => Boolean(tag)))).sort();

  return {
    handle: valid?.handle ?? null,
    selectorUsed: valid?.selector ?? null,
    demoFound: demos.length > 0,
    demoType: valid?.demoType ?? demos[0]?.type ?? null,
    candidateCount: candidates.length,
    eligibleCandidateCount: candidates.filter((candidate) => candidate.eligible).length,
    customElementTagNames,
    candidates: topCandidates,
    selectedCandidate,
    selectedScore: valid?.score ?? null,
    confidence,
    reviewStatus: valid ? reviewStatusFor(confidence, true) : "rejected",
    allCandidates: ranked,
    failureReason: demos.length === 0
      ? "demo-not-found"
      : candidates.length === 0
        ? "demo-found-component-not-found"
        : valid
          ? null
          : "no-capturable-candidate",
  };
}
