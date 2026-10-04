import type { ElementHandle, Page } from "playwright";

export type Confidence = "high" | "medium" | "low";
export type ReviewStatus = "auto-approved" | "ai-approved" | "needs-review" | "rejected";

export type DemoRegion = {
  handle: ElementHandle<Element>;
  selector: string;
  type: string;
  index: number;
  priority: number;
};

export type CandidateSummary = {
  id?: string;
  text: string;
  tagName?: string;
  role?: string;
  ariaLabel?: string;
  componentTagName?: string | null;
  classNames?: string;
  score: number;
  nearbyHeading: string | null;
  isNativeInteractive?: boolean;
  containsNestedInteractive?: boolean;
  demoRegionId?: string;
  demoRegionHeading?: string | null;
  insideDemoRegion?: boolean;
  targetContextScore?: number;
  exclusionReason?: string | null;
  boundingBox?: { x: number; y: number; width: number; height: number } | null;
  chromeEvidence?: string[];
  rejectionReasons: string[];
};

export type Candidate = {
  handle: ElementHandle<Element>;
  selector: string;
  text: string;
  ariaLabel: string;
  componentTagName: string | null;
  classNames: string;
  tagName: string;
  role: string;
  disabled: boolean;
  nearbyHeading: string | null;
  isNativeInteractive: boolean;
  containsNestedInteractive: boolean;
  demoRegionId: string;
  demoRegionHeading: string | null;
  insideDemoRegion: boolean;
  targetContextScore: number;
  exclusionReason: string | null;
  eligible: boolean;
  demoIndex: number;
  candidateIndex: number;
  demoType: string;
  visible: boolean;
  box: { x: number; y: number; width: number; height: number } | null;
  insideChrome: boolean;
  chromeEvidence: string[];
  score: number;
  rejectionReasons: string[];
};

export type CandidateBase = Omit<Candidate, "score" | "rejectionReasons">;

export type SelectionDiagnostics = {
  demoFound: boolean;
  demoType: string | null;
  candidateCount: number;
  eligibleCandidateCount: number;
  customElementTagNames: string[];
  candidates: CandidateSummary[];
  selectedCandidate: CandidateSummary | null;
  selectedScore: number | null;
  confidence: Confidence | null;
  reviewStatus: ReviewStatus;
  failureReason: string | null;
};

export type ButtonSelection = SelectionDiagnostics & {
  handle: ElementHandle<Element> | null;
  selectorUsed: string | null;
  allCandidates: Candidate[];
};

export type NavigationDiagnostics = {
  navigationStatus: "success" | "failed";
  httpStatus: number | null;
  domContentLoaded: boolean;
  documentTitle: string | null;
  bodyTextLength: number | null;
};

export type CaptureAdapter = {
  matches(url: string, systemId: string): boolean;
  demoSelectors?: Array<{ selector: string; type: string; priority: number }>;
  candidateSelectors?: string[];
  frameSelectors?: string[];
  exclusions?: string[];
  waitFor?: (page: Page) => Promise<void>;
  transformCandidateScore?: (candidate: Candidate, score: number, rejectionReasons: string[]) => { score: number; rejectionReasons: string[] };
};

// Structural chrome only - selectors here are strong signals on their own
// (real landmark roles, real nav/cookie widgets). Never add a bare
// class-name substring like "card"/"promo"/"banner" here: those show up on
// legitimate component demo wrappers too (e.g. Amplify UI, Ant Design,
// Forma 36 wrap their live examples in a "*-card" container) and previously
// caused real specimens to be misclassified as chrome. Weak, class-only
// signals belong in WEAK_CONTAINER_HINTS below, gated on resource/promo text.
export const NAV_ANCESTORS = [
  "header", "nav", "footer",
  "[role='navigation']", "[role='banner']", "[role='contentinfo']", "[role='tab']", "[role='tablist']",
  "[class*='cookie' i]", "[class*='consent' i]", "[id*='cookie' i]", "[id*='consent' i]",
  "[class*='onetrust' i]", "[id*='onetrust' i]", "[class*='ot-sdk' i]", "[class*='cookiebot' i]", "[class*='osano' i]", "[class*='trustarc' i]",
  "[class*='copy' i]", "[aria-label*='copy' i]",
].join(", ");

// Weak container hints: a class name alone (card/promo/banner) is not
// evidence of chrome. Only treated as chrome when the container's own text
// also carries a resource/promo signal (see RESOURCE_OR_PROMO_TEXT), and
// only outside a high-confidence demo region (see isInsideChrome).
export const WEAK_CONTAINER_HINTS = ["[class*='card' i]", "[class*='promo' i]", "[class*='banner' i]"].join(", ");

export const RESOURCE_OR_PROMO_TEXT =
  /resource|download|design[- ]?kit|ui[- ]?kit|xd file|view source|source code|view on github|figma|sketch|storybook|changelog|framework/i;

export const DEFAULT_DEMO_SELECTORS = [
  { selector: "#storybook-root, [data-testid='storybook-root'], .sb-show-main", type: "storybook", priority: 40 },
  { selector: ".docs-story", type: "storybook-docs-story", priority: 35 },
  { selector: "[class*='example' i], [class*='demo' i], [class*='preview' i], [class*='canvas' i]", type: "demo-container", priority: 30 },
  { selector: "[data-testid*='demo' i], [data-testid*='preview' i], [data-testid*='example' i]", type: "testid-demo-container", priority: 30 },
  { selector: "main, article, [role='main']", type: "main-content-fallback", priority: 5 },
];

export const DEFAULT_BUTTON_CANDIDATE_SELECTORS = [
  "button",
  "[role='button']",
  "a[role='button']",
  "a[class*='button' i]",
  "a[class*='btn' i]",
  "input[type='button']",
  "input[type='submit']",
  "input[type='reset']",
  "[class*='button' i]",
  "[class*='btn' i]",
];

export function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([promise, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))]);
}
