# Component Cover Capture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Correct component links, then capture component only covers for 10 pilot systems with one rule per site.

**Architecture:** `sites.ts` holds link and capture settings per system. The existing link builder reads it. A new Playwright script reads links and rules, and writes webp covers plus `covers.json`, which the gallery uses as its last cover source.

**Tech Stack:** TypeScript, tsx, Playwright, sharp (all already installed)

**Spec:** `docs/superpowers/specs/2026-12-25-component-cover-capture-design.md`

## Global Constraints

- No new dependencies.
- At most 2 pages at a time per site. Respect `robots.txt`. Never work around bot blocking.
- Existing 39 covers always win.
- No em or en dashes in code, copy or docs.
- Nothing is committed until the user asks.

## Review Focus

- First visit redirects to a welcome page: visit twice, never save the welcome page.
- Page returns 200 but shows another component or a homepage: `wrong-page`.
- Demo box exists but is empty: `rejected`.
- Rebuilding one system must leave every other system's links unchanged.
- Run is killed midway: finished records survive and are skipped next time.

---

### Task 1: Site rules and pure checks

**Files:** Create `scripts/covers/sites.ts`, `scripts/covers/checks.ts`, `scripts/covers/check-covers.ts`; modify `package.json`

**Interfaces, produces:**
- `type SiteRule = { demo?: string; docsUrl?: string; allowPaths?: string[]; visitTwice?: boolean; frame?: string; hide?: string; skip?: string; reject?: string[]; components?: Record<string, { demo?: string }> }`
- `SITES: Record<string, SiteRule>`
- `isAllowed(url: string, rule?: SiteRule): boolean`
- `isRightPage(p: { requested: string; final: string; title: string; headings: string[]; name: string }): boolean`
- `imageProblem(png: Buffer): Promise<"blank" | "tiny" | null>`

- [ ] Write asserts in `check-covers.ts`: Vercel blog rejected and `/geist/` allowed; Visa welcome page rejected; Visa button with added query accepted; 404 heading rejected; plain white image is `blank`; image with a button shape passes.
- [ ] Run `npm run check:covers`, expect failure. Implement, expect pass.

### Task 2: Links

**Files:** Modify `scripts/build-component-urls.ts`

**Interfaces:** consumes `SITES`, `isAllowed`. Adds `--system a,b`, which replaces only those systems in the three output files.

- [ ] Start from `docsUrl` when set; filter candidates with `isAllowed`.
- [ ] Rebuild Spectrum, Morningstar, GOV.UK and Vercel. Confirm all other systems are unchanged and new links return 200.

### Task 3: Capture

**Files:** Create `scripts/covers/capture.ts`, `scripts/covers/normalize-cover.ts` (moved logic from the gitignored copy); modify `package.json`, `.gitignore`

**Interfaces, produces:** `scripts/output/covers.json`, a map from `systemId::matchedComponentName` to `{ status, reason, image, background, url, date }`.

- [ ] Implement spec sections 3 to 5, with `--system`, `--component` and `--force`.
- [ ] Run Primer twice. Second run captures nothing new.

### Task 4: Pilot rules

- [ ] Add rules for the 10 pilot systems, capture, look at every contact sheet, fix rules, and put bad covers in `reject`.
- [ ] Report good covers divided by pilot links against the 70% bar.

### Task 5: Gallery

**Files:** Modify `lib/component-relationships.ts`

- [ ] Use `covers.json` images after both existing sources.
- [ ] Run lint, `check:filters`, `check:covers`, tsc and build. Open one gallery page in a browser and confirm new covers show.
