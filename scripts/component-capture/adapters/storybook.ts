import type { CaptureAdapter } from "../core/types";

export const storybookAdapter: CaptureAdapter = {
  matches: (url, systemId) => systemId === "cedar" || /storybook|\/iframe\.html|chromatic|components\/\?path=/i.test(url),
  demoSelectors: [
    { selector: "#storybook-root, #root, [data-testid='storybook-root'], .sb-show-main", type: "storybook", priority: 60 },
    { selector: "iframe", type: "iframe", priority: 50 },
  ],
  waitFor: async (page) => {
    await page.waitForLoadState("domcontentloaded").catch(() => undefined);
    await page.waitForFunction(() => document.body?.innerText?.length > 0, undefined, { timeout: 5000 }).catch(() => undefined);
  },
};
