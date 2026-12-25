// One entry per design system: where its component docs live, and which box
// on those pages holds the rendered demo. Sites build every component page
// from one template, so a single selector normally covers the whole system.
export type SiteRule = {
  /** CSS selector for the demo box. Missing means the system is not captured yet. */
  demo?: string;
  /** Selector for the iframe that holds the docs, when demo lives inside one. Nested frames: "outer >> inner". */
  frame?: string;
  /** Where to start looking for component links, when site_url is wrong or too broad. */
  docsUrl?: string;
  /** Only links whose path starts with one of these count as components. */
  allowPaths?: string[];
  /** Site sends the first visit of a session to a welcome page. */
  visitTwice?: boolean;
  /** CSS added to the page before capture, to hide clutter around the demo. */
  css?: string;
  /** Extra milliseconds to wait for slow demos. */
  wait?: number;
  /** Do not capture, with the reason. */
  skip?: string;
  /** Component names whose capture looked wrong in review. */
  reject?: string[];
  /** Per component overrides, keyed by component name. */
  components?: Record<string, { demo?: string }>;
};

export const SITES: Record<string, SiteRule> = {
  "adobe-spectrum": {
    demo: ".playground-preview iframe",
    docsUrl: "https://spectrum.adobe.com/",
    allowPaths: ["/web/rsp/components/"],
  },
  "alibaba-ant-design": {
    demo: ".code-box-demo",
    css: ".code-box-meta { visibility: hidden !important; }",
    allowPaths: ["/components/"],
  },
  "braid-design-system": {
    docsUrl: "https://seek-oss.github.io/braid-design-system/components/",
    demo: ".o0m60n0",
    css: ".o0m60n0 { background: #ffffff !important; }",
    // Its demo is a gray placeholder, not a link.
    reject: ["Link"],
    allowPaths: ["/braid-design-system/components/"],
  },
  "github-primer": {
    demo: "[class*='ComponentExample__preview']",
    allowPaths: ["/product/components/"],
  },
  "gov-uk-design-system": {
    demo: "iframe.app-example__frame",
    css: "iframe { resize: none !important; }",
    reject: ["Skip link"],
    docsUrl: "https://design-system.service.gov.uk/components/",
    allowPaths: ["/components/"],
  },
  "hashicorp-helios": {
    // Wireframes or fragments instead of the component.
    reject: ["Tag", "Table", "Advanced table", "Badge"],
    allowPaths: ["/components/"],
    // No demo box on this site. Examples sit loose between paragraphs, as an
    // example row, a single component, or an image of the component.
    demo: "#guidelines > .doc-layout, #guidelines > p img, #guidelines > [class*='hds-']:not(.hds-icon, .hds-text)",
  },
  mantine: {
    docsUrl: "https://mantine.dev/",
    allowPaths: ["/core/", "/dates/", "/charts/"],
    demo: ".m_a3c6e060",
  },
  "mesh-design-system": {
    demo: "[class*='CodeBlock_Preview']",
    allowPaths: ["/components/"],
  },
  "morningstar-design-system": {
    frame: "iframe.component-page__iframe",
    // The first exhibit is an annotated anatomy diagram, so start after Usage.
    demo: "#usage ~ figure .mdps-exhibit__content",
    // Shown inside a larger screen where something else dominates.
    reject: ["Button", "Avatar"],
    docsUrl: "https://design.morningstar.com/systems/product/components/overview",
    allowPaths: ["/systems/product/components/"],
  },
  vercel: {
    docsUrl: "https://vercel.com/geist/introduction",
    allowPaths: ["/geist/"],
  },
  "visa-product-design-system": {
    visitTwice: true,
    demo: ".code-display iframe",
    css: ".code-display, .checkerboard { background: #ffffff !important; }",
    wait: 3500,
    // Its preview frame is too short and cuts these off.
    reject: ["Banner", "Section message", "Flag"],
    allowPaths: ["/components/"],
  },
  "semrush-intergalactic-design-system": { demo: ".canvas-runtime" },
  nordhealth: { demo: ".example-preview" },
  "singapore-government-design-system": { demo: ".interactive-demo" },
  reshaped: { demo: "[class*='ComponentPreview-module'][class*='__root']" },
  "shadcn-ui": { demo: "[data-slot='preview']" },
  "scottish-government-design-system": { demo: ".mg_preview__iframe, .mg_preview__illustration" },
  "gitlab-design-system-pajamas": {
    demo: ".background-example-pattern",
    css: ".background-example-pattern { background: #ffffff !important; }",
  },
  shoelace: {
    demo: ".code-preview__preview",
    // A "now Web Awesome" announcement dialog opens on every visit.
    css: "body > sl-dialog { display: none !important; }",
  },
  "u-s-cms-gov-design-system": { demo: ".c-storybook-example__iframe" },
  kolibri: { demo: ".preview" },
  duet: { demo: ".component-iframe iframe" },
  "aws-cloudscape-design-system": { demo: "[data-testid='preview']" },
  "zendesk-garden": { demo: "[class*='CodeExample___StyledDiv-']" },
  "nsw-design-system": { demo: ".nsw-docs__example" },
  // The top demo is a props panel with code; the examples below show the component alone.
  "amplify-ui": { demo: ".example", css: ".example-code { display: none !important; }" },
  patternfly: { demo: "[class^='ws-react-']" },
  "contentful-forma-36": { demo: ".css-1tuyv8s" },
  // The live playground sits on a /code tab; the default guide tab has an image.
  "siemens-ix": { demo: "[class*='img_']" },
  "u-s-web-design-standards": { demo: ".site-component-preview .usa-accordion__content" },
  "just-eat-takeaway-com-pie-design-system": { demo: ".c-contentPage-img" },
  "michelin-motion": { demo: ".intro" },
  "dell-design-system": { demo: ".visualCue" },
  cedar: { frame: ".storybook-demo__iframe >> #storybook-preview-iframe", demo: ".docs-story", wait: 1500 },
  "nhs-uk-service-manual": { demo: ".app-design-example__frame" },
  "new-york-state-design-system": { demo: ".code-preview__preview" },
  "priceline-design-system": { demo: ".react-live-preview" },
  kontur: { demo: ".yt-example" },
  "lemon-squeezy-wedges": { demo: ".preview" },
  "mozilla-protocol": { demo: ".Preview-iframe" },
  "denmark-common-design-system": { demo: ".component-example" },
  "enigma-boundless": { demo: ".demo-section-example" },
  "wmca-design-system": { demo: ".wmcads-website-code-example__inner-wrap" },
  "bold-bridge-design-system": { demo: ".css-am8j60" },
  "welcome-ui": { demo: "[class^='card_body'] > div" },
  "google-material-design": { demo: "iframe", wait: 1500 },
  "semi-design": { demo: ".liveCodeDemoCenter" },
  "untitled-ui": { demo: "iframe", skip: "demos are Figma embeds that answer 403 to automated visits" },
  "astro-uxds": { demo: "main", skip: "component pages now redirect to a sign in page" },
  "adjust-atlas": { demo: "main", skip: "every link redirects to atlas.adeven.com home" },
};
