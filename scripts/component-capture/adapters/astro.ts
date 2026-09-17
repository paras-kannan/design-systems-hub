import type { CaptureAdapter } from "../core/types";

export const astroAdapter: CaptureAdapter = {
  matches: (_url, systemId) => systemId === "astro-uxds",
  demoSelectors: [
    { selector: "main, article, [role='main']", type: "astro-main", priority: 60 },
  ],
  candidateSelectors: ["rux-button"],
};
