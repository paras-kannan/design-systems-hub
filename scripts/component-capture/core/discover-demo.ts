import type { Page } from "playwright";
import { DEFAULT_DEMO_SELECTORS, NAV_ANCESTORS, type CaptureAdapter, type DemoRegion, withTimeout } from "./types";

const DEMO_HEADING_TEXT = /^(basic|default|primary|example|examples|demo|preview|usage)$/i;

async function addUniqueDemo(regions: DemoRegion[], region: DemoRegion) {
  const box = await region.handle.boundingBox().catch(() => null);
  if (!box || box.width < 20 || box.height < 20) return;
  const alreadySeen = regions.some((existing) => existing.handle === region.handle);
  if (!alreadySeen) regions.push(region);
}

// Some design systems (Astro UXDS, Dell Design System, and likely others)
// embed their live component demo as a cross-origin iframe pointing at a
// separately-hosted Storybook instance, rather than rendering it directly in
// the page. Playwright's page.frames() DOES include cross-origin iframes, but
// they load asynchronously AFTER the outer page's own content is ready - the
// existing "wait for document.body.innerText.length > 0" check only looks at
// the OUTER page, so we were scanning for demo content before the iframe had
// loaded anything at all. Give every non-main frame a bounded chance to
// finish loading before we start searching them.
async function waitForFramesReady(page: Page, timeoutMs = 4000) {
  const frames = page.frames().filter((frame) => frame !== page.mainFrame());
  await Promise.all(
    frames.map((frame) =>
      withTimeout(
        frame.waitForFunction(() => document.readyState === "complete" && (document.body?.children.length ?? 0) > 0).catch(() => undefined),
        timeoutMs,
        undefined,
      ),
    ),
  );
}

export async function findDemoRegions(page: Page, adapter?: CaptureAdapter): Promise<DemoRegion[]> {
  const regions: DemoRegion[] = [];
  const demoSelectors = [...(adapter?.demoSelectors ?? []), ...DEFAULT_DEMO_SELECTORS];

  await waitForFramesReady(page);

  for (const frame of page.frames()) {
    for (const item of demoSelectors) {
      const handles = await withTimeout(frame.$$(item.selector).catch(() => []), 3000, []);
      for (const handle of handles.slice(0, 12)) {
        const insideChrome = await handle.evaluate((el, navSelector) => Boolean(el.closest(navSelector)), NAV_ANCESTORS).catch(() => true);
        if (insideChrome) continue;
        await addUniqueDemo(regions, { handle, selector: item.selector, type: item.type, index: regions.length, priority: item.priority });
      }
    }

    const headings = await withTimeout(frame.$$("h1, h2, h3, h4").catch(() => []), 3000, []);
    for (const heading of headings.slice(0, 40)) {
      const text = (await heading.innerText().catch(() => "")).trim();
      if (!DEMO_HEADING_TEXT.test(text)) continue;
      const demoHandle = await heading.evaluateHandle((el) => {
        const selector = "button, [role='button'], a[role='button'], a[class*='button' i], a[class*='btn' i], input[type='button'], input[type='submit'], input[type='reset'], [class*='button' i], [class*='btn' i]";
        const hasButton = (node: Element | null) => Boolean(node?.querySelector(selector));
        for (let sibling = el.nextElementSibling; sibling; sibling = sibling.nextElementSibling) {
          if (hasButton(sibling)) return sibling;
        }
        const section = el.closest("section, article");
        if (hasButton(section)) return section;
        return null;
      }).catch(() => null);
      const element = demoHandle?.asElement();
      if (element) {
        await addUniqueDemo(regions, { handle: element, selector: `heading:${text}`, type: "heading-near-demo", index: regions.length, priority: 45 });
      }
    }
  }

  return regions.sort((a, b) => b.priority - a.priority || a.index - b.index).slice(0, 20);
}
