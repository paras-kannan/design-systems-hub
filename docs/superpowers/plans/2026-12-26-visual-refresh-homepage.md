# Visual Refresh: Homepage Proof Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the homepage in warm paper, ink and violet as the proof page, leaving every other page exactly as today.

**Architecture:** A theme selector `body:has(.paper)` in `app/globals.css` overrides the existing tokens and sets Geist, so only a page whose root carries `className="paper"` (plus its body and footer) changes. Homepage components get small CSS edits so cards float, violet text uses the darker ink token, and hover and load motion feel alive.

**Tech Stack:** Next.js 16 App Router, CSS Modules, `next/font/google` (Geist), Playwright for the check script.

**Spec:** `docs/superpowers/specs/2026-12-26-visual-refresh-design.md`

## Global Constraints
- Palette, exact values: paper `#fbf8f4`, card `#ffffff`, edge `#efe9e1`, edge hover `#e3dacd`, subtle well `#f6f1ea`, ink `#1c1a17`, muted `#6b655c`, violet `#6d5cff`, violet ink `#4a3bd6`, soft violet `#ece9ff`, glow `#b9b0ff80`.
- Health colors stay green, amber and red; violet never marks status.
- Violet text always uses `--atlas-ink`; `--atlas` is only for glows, edges, fills and focus.
- Only the homepage hero loops; everything else animates once or on hover; `prefers-reduced-motion: reduce` turns motion off.
- No new dependencies besides the Geist font from `next/font/google`. No layout or copy changes.
- Pages other than `/` must render exactly as before.

## Review Focus
- Other pages unchanged: `/design-systems` body stays white and Arial. Pinned in Task 1's check script.
- Violet small text contrast: the hero eyebrow on paper must reach at least 4.5:1. Pinned in Task 1's check script.
- Reduced motion: no card transform on hover and no fade-up when the user asks for reduced motion. Pinned in Task 3's check.
- Footer and page edges on `/` are paper, with no white seam. Pinned in Task 1's check script.
- Narrow screens (375px): no horizontal scroll on `/`. Pinned in Task 3's check.

---

### Task 1: Theme foundation and check script

**Files:**
- Create: `scripts/check-paper-theme.ts`
- Modify: `app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `package.json` (script `check:theme`)

**Interfaces:**
- Produces: CSS custom properties on `body:has(.paper)`: `--background`, `--foreground`, `--border`, `--border-hover`, `--gray-subtle`, `--gray-muted`, `--atlas` (`#6d5cff`), `--atlas-deep`, plus new `--atlas-ink` (`#4a3bd6`), `--atlas-soft` (`#ece9ff`), `--card` (`#ffffff`), `--edge` (`#efe9e1`), `--edge-hover` (`#e3dacd`), `--glow` (`#b9b0ff80`). The Geist font variable is `--font-geist`. The opt-in class name is `paper`.

- [ ] **Step 1: Write `scripts/check-paper-theme.ts`**, a Playwright script that takes the base URL (default `http://localhost:3000`) and exits non-zero on failure. Assertions:
  - On `/`: body background is `rgb(251, 248, 244)`; body computed `font-family` contains `Geist`; footer background is not `rgb(255, 255, 255)`.
  - On `/design-systems`: body background is `rgb(255, 255, 255)`; `font-family` does not contain `Geist`.
  - On `/`: the hero eyebrow (`[class*="eyebrow"]` inside the hero) color against the paper gives a contrast ratio of at least 4.5 (compute WCAG relative luminance in the script).
- [ ] **Step 2: Run it to see it fail.** Run: `npx tsx scripts/check-paper-theme.ts`. Expected: FAIL on the first `/` background assertion.
- [ ] **Step 3: Load Geist** in `app/layout.tsx` with `Geist({ subsets: ["latin"], variable: "--font-geist" })` and add `geist.variable` to `<html className>`. This defines the variable everywhere but changes nothing visually.
- [ ] **Step 4: Add the theme** to `app/globals.css`: one `body:has(.paper)` rule setting the tokens from the Interfaces block (`--background: #fbf8f4`, `--foreground: #1c1a17`, `--border: #efe9e1`, `--border-hover: #e3dacd`, `--gray-subtle: #f6f1ea`, `--gray-muted: #6b655c`, `--atlas-deep: #4a3bd6`, the rest as listed) and `font-family: var(--font-geist), Arial, sans-serif`. Also add a global `@media (prefers-reduced-motion: reduce)` rule that sets animation and transition durations to near zero and turns off hover transforms. The hero loops may simply stop there; they must not leave logos hidden mid-fade.
- [ ] **Step 5: Opt the homepage in**: `<main className="paper">` in `app/page.tsx`. Add `"check:theme": "tsx scripts/check-paper-theme.ts"` to `package.json`.
- [ ] **Step 6: Run the check.** Run: `npm run check:theme`. Expected: the contrast assertion may still fail if the eyebrow reads `--atlas`; every other assertion passes. Task 2 fixes the eyebrow.
- [ ] **Step 7: Commit** only when the user asks.

### Task 2: Hero and header

**Files:**
- Modify: `components/Hero.module.css`, `components/SiteHeader.module.css`, `components/SearchInput.module.css`

**Interfaces:**
- Consumes: tokens from Task 1 (`--atlas`, `--atlas-ink`, `--glow`, `--card`, `--edge`).

- [ ] **Step 1: Hero.** Eyebrow color becomes `var(--atlas-ink)`. Add a soft violet glow behind the headline (radial gradient using `--glow`, behind content, no layout shift). Primary action becomes a black pill (`--foreground` fill, white text, `border-radius: 999px`) that presses down slightly on `:active`. The looping trace lines and logo reveal stay; the trace gradient uses `--atlas`. The builder may add soft violet tints into the logo field (spec: color in the hero is open).
- [ ] **Step 2: Header and search.** Header background uses `--background` with its existing blur; bottom border uses `--edge`. Search field: white `--card` fill, `--edge` border, violet focus ring (already `--atlas`).
- [ ] **Step 3: Verify.** Run: `npm run check:theme`. Expected: all assertions pass, including the contrast check. Screenshot `/` at 1280px and compare with the "Warm paper and ink" mockup.
- [ ] **Step 4: Commit** only when the user asks.

### Task 3: Homepage sections, footer and motion

**Files:**
- Modify: `components/InsideCodexSection.module.css`, `components/FeaturedSystemsSection.module.css`, `components/InsideDesignSystemSection.module.css`, `components/SiteFooter.module.css`, `scripts/check-paper-theme.ts`

**Interfaces:**
- Consumes: tokens from Task 1.

- [ ] **Step 1: Extend the check script** with:
  - On `/` at 375px wide: `document.documentElement.scrollWidth <= innerWidth`.
  - On `/` with `reducedMotion: "reduce"`: hovering the first `[class*="statCard"]` leaves its computed `transform` as `none`.
  - On `/` without reduced motion: hovering the first `[class*="statCard"]` gives a `transform` other than `none` after 400ms.
- [ ] **Step 2: Run it to see the hover assertion fail.** Expected: FAIL on the hover transform.
- [ ] **Step 3: Floating cards.** Stat cards (`.statCard`), featured system rows (`.rowLink`) and the "Inside a design system" cards (`.card`) get `--card` fill, a 1px `--edge` outline, `border-radius: var(--radius)`, and on hover a `translateY(-4px)` lift with a soft warm shadow and an `--edge-hover` outline, using `--motion-base` and `--ease-out`. Any violet text in these files switches from `--atlas` to `--atlas-ink`. Brand colors inside the specimen mockups in `InsideDesignSystemSection` stay as they are.
- [ ] **Step 4: Fade-up.** Each homepage section fades up once on load with the existing `fadeInUp` keyframe, slightly staggered.
- [ ] **Step 5: Footer.** Background uses `--gray-subtle` (warm well on themed pages), the logo mark keeps its look, link hover arrows use `--atlas-ink`.
- [ ] **Step 6: Verify.** Run: `npm run check:theme`, then `npx tsc --noEmit` and `npx eslint app components scripts/check-paper-theme.ts`. Expected: all pass. Screenshot `/` at 1280px and 375px, and `/design-systems` to confirm it is unchanged.
- [ ] **Step 7: Commit** only when the user asks. Then show the author the homepage in the browser for the proof review.
