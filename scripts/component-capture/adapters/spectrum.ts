import type { CaptureAdapter } from "../core/types";

export const spectrumAdapter: CaptureAdapter = {
  matches: (_url, systemId) => systemId === "adobe-spectrum",
  demoSelectors: [
    { selector: "sp-theme, [class*='spectrum-Examples' i], [class*='example' i], main", type: "spectrum-demo", priority: 55 },
  ],
  candidateSelectors: [
    "sp-button",
    "[class*='spectrum-Button' i]",
  ],
  // Spectrum docs put real examples inside containers whose class names can
  // trip the generic chrome/card filter. Keep this exception local.
  exclusions: [
    "sp-theme",
    "[class*='spectrum-Examples' i]",
    "[class*='example' i]",
    "main",
  ],
};
