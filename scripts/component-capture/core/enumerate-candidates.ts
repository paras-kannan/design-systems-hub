import { DEFAULT_BUTTON_CANDIDATE_SELECTORS, NAV_ANCESTORS, RESOURCE_OR_PROMO_TEXT, WEAK_CONTAINER_HINTS, type Candidate, type CandidateBase, type CaptureAdapter, type DemoRegion, withTimeout } from "./types";
import { scoreCandidate } from "./score-candidates";

async function readCandidateMetadata(handle: import("playwright").ElementHandle<Element>) {
  return handle.evaluate((el) => {
    const htmlEl = el as HTMLElement;
    const label = htmlEl.getAttribute("aria-label") ?? "";
    const text = htmlEl.innerText?.trim() || htmlEl.getAttribute("value") || label || "";
    const role = htmlEl.getAttribute("role") ?? "";
    const tagName = htmlEl.tagName;
    const componentTagName = tagName.includes("-") ? tagName.toLowerCase() : null;
    const classNames = typeof htmlEl.className === "string" ? htmlEl.className : String(htmlEl.className || "");
    const disabled = Boolean(
      htmlEl.getAttribute("aria-disabled") === "true" ||
      (htmlEl as HTMLButtonElement | HTMLInputElement).disabled,
    );
    const section = htmlEl.closest("section, article, [class*='example' i], [class*='demo' i], [class*='preview' i], [class*='canvas' i]");
    const localHeading = section?.querySelector("h1, h2, h3, h4, h5, h6")?.textContent?.trim() ?? null;
    let previousHeading: string | null = null;
    const headings = Array.from(htmlEl.ownerDocument.querySelectorAll("h1, h2, h3, h4, h5, h6"));
    for (const heading of headings) {
      const position = heading.compareDocumentPosition(htmlEl);
      if (position & Node.DOCUMENT_POSITION_FOLLOWING) {
        previousHeading = heading.textContent?.trim() || previousHeading;
      }
    }
    const NATIVE_INTERACTIVE_SELECTOR = "button, a[role='button'], input[type='button'], input[type='submit'], input[type='reset'], [role='button']";
    const isNativeInteractive = htmlEl.matches(NATIVE_INTERACTIVE_SELECTOR);
    const containsNestedInteractive = !isNativeInteractive && htmlEl.querySelector(NATIVE_INTERACTIVE_SELECTOR) !== null;
    return { text, ariaLabel: label, componentTagName, classNames, tagName, role, disabled, nearbyHeading: localHeading || previousHeading, isNativeInteractive, containsNestedInteractive };
  }).catch(() => ({ text: "", ariaLabel: "", componentTagName: null, classNames: "", tagName: "", role: "", disabled: false, nearbyHeading: null, isNativeInteractive: false, containsNestedInteractive: false }));
}

function contextForCandidate(candidate: Omit<CandidateBase, "eligible" | "targetContextScore" | "exclusionReason">): Pick<CandidateBase, "eligible" | "targetContextScore" | "exclusionReason"> {
  const text = `${candidate.text} ${candidate.ariaLabel}`.trim();
  const classNames = candidate.classNames.toLowerCase();
  const heading = `${candidate.nearbyHeading ?? ""} ${candidate.demoRegionHeading ?? ""}`.toLowerCase();
  const tag = `${candidate.tagName} ${candidate.componentTagName ?? ""}`.toLowerCase();
  // A wrapper/card that merely contains a real button (but isn't one
  // itself) is not the button - capturing it grabs surrounding card text
  // (title/description) that isn't part of the button at all.
  if (candidate.containsNestedInteractive) {
    return { eligible: false, targetContextScore: 0, exclusionReason: "wrapper-contains-nested-interactive" };
  }

  const docActionText = /download ui kit|download|view source|edit|copy|open github|view on github|design kit|figma|xd file|sketch|back to top|next|previous|theme|search|menu|fullscreen/i;
  const docRegionText = /resource|download|design-kit|ui-kit|github/i;
  // Anchored to a whole class token, not a substring - compound/camelCase
  // classes like "topNavigationBar" false-positived on "navigation" before.
  // Structural nav/header/footer ancestors are already caught by
  // isInsideChrome()'s ancestor check, so this only needs to catch classes
  // that literally ARE the chrome region name.
  const docRegionClassToken = /^(resource|download|toolbar|sidenav|navigation|page-?header)$/i;

  if (docActionText.test(text)) {
    return { eligible: false, targetContextScore: 0, exclusionReason: "documentation-action" };
  }
  if (docRegionText.test(text) || classNames.split(/\s+/).some((token) => docRegionClassToken.test(token))) {
    return { eligible: false, targetContextScore: 0, exclusionReason: "documentation-region" };
  }

  let targetContextScore = 0;
  // insideDemoRegion alone clears the eligibility bar on its own - being
  // inside a real demo/storybook/example container is the strongest single
  // signal. isNativeInteractive alone does not clear it (20 < 30) - it
  // needs a second, weaker signal (heading keyword) to confirm. Heading
  // keyword is a demoted bonus, never a requirement by itself.
  if (candidate.insideDemoRegion) targetContextScore += 35;
  if (candidate.isNativeInteractive) targetContextScore += 20;
  if (/button|default|primary|basic/.test(heading)) targetContextScore += 15;
  if (/sp-button|spectrum-button/.test(tag) || /spectrum-button/.test(classNames)) targetContextScore += 40;

  const eligible = targetContextScore >= 30;
  return { eligible, targetContextScore, exclusionReason: eligible ? null : "missing-target-component-context" };
}

// A class name alone (card/promo/banner) is not evidence of chrome - lots of
// legitimate component demo wrappers use "*-card" containers. Structural
// landmarks (header/nav/footer/cookie widgets) always count. Weak
// class-only containers only count when: (a) we're not already inside a
// high-confidence demo region (the region itself already proved this is the
// right place to look), and (b) the container's own text also carries a
// resource/promo signal ("Download", "View source", "Design kit", ...).
async function isInsideChrome(
  handle: import("playwright").ElementHandle<Element>,
  insideDemoRegion: boolean,
  adapter?: CaptureAdapter,
): Promise<{ insideChrome: boolean; chromeEvidence: string[] }> {
  return handle.evaluate(
    (el, args) => {
      const element = el as Element;
      const isExcluded = args.exclusions.length > 0 && args.exclusions.some((sel) => Boolean(element.closest(sel)));

      const strongAncestor = element.closest(args.navSelector);
      if (strongAncestor && !isExcluded) {
        const evidence = strongAncestor.getAttribute("role")
          ? `ancestor-role-${strongAncestor.getAttribute("role")}`
          : `ancestor-tag-${strongAncestor.tagName.toLowerCase()}`;
        return { insideChrome: true, chromeEvidence: [evidence] };
      }

      if (!args.insideDemoRegion) {
        const weakAncestor = element.closest(args.weakContainerHints);
        if (weakAncestor && !isExcluded) {
          const resourceRegex = new RegExp(args.resourceTextSource, "i");
          const containerText = (weakAncestor as HTMLElement).innerText ?? "";
          const match = containerText.match(resourceRegex);
          if (match) {
            return { insideChrome: true, chromeEvidence: ["resource-or-promo-region", `text:${match[0].slice(0, 40)}`] };
          }
        }
      }

      return { insideChrome: false, chromeEvidence: [] };
    },
    {
      navSelector: NAV_ANCESTORS,
      weakContainerHints: WEAK_CONTAINER_HINTS,
      resourceTextSource: RESOURCE_OR_PROMO_TEXT.source,
      exclusions: adapter?.exclusions ?? [],
      insideDemoRegion,
    },
  ).catch(() => ({ insideChrome: true, chromeEvidence: ["evaluate-failed"] }));
}

export async function enumerateCandidates(demos: DemoRegion[], adapter?: CaptureAdapter): Promise<Candidate[]> {
  const candidates: Candidate[] = [];
  const candidateSelector = [...(adapter?.candidateSelectors ?? []), ...DEFAULT_BUTTON_CANDIDATE_SELECTORS].join(", ");

  for (const demo of demos) {
    const handles = await withTimeout(demo.handle.$$(candidateSelector).catch(() => []), 3000, []);
    let candidateIndex = 0;
    const insideDemoRegion = demo.type !== "main-content-fallback";
    for (const handle of handles.slice(0, 80)) {
      const visible = await handle.isVisible().catch(() => false);
      const box = await handle.boundingBox().catch(() => null);
      const { insideChrome, chromeEvidence } = await isInsideChrome(handle, insideDemoRegion, adapter);
      const metadata = await readCandidateMetadata(handle);
      const baseWithoutContext = {
        handle,
        selector: `${demo.selector} >> ${candidateSelector}`,
        ...metadata,
        demoRegionId: `region-${demo.index + 1}`,
        demoRegionHeading: metadata.nearbyHeading,
        insideDemoRegion,
        demoIndex: demo.index,
        candidateIndex,
        demoType: demo.type,
        visible,
        box: box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null,
        insideChrome,
        chromeEvidence,
      };
      const base: CandidateBase = { ...baseWithoutContext, ...contextForCandidate(baseWithoutContext) };
      const scored = scoreCandidate(base, adapter);
      candidates.push({ ...base, ...scored });
      candidateIndex++;
    }
  }

  return candidates;
}
