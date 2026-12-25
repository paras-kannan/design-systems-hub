# Component cover capture

Status: draft, waiting for approval.

## Intent

Every card in the component gallery (`/components/[slug]`) should show the
real component from that design system. Today 39 of 1,714 cards have a cover,
all of them Button. Earlier scrapers failed too often, and making covers by
hand for every system is too much work.

## Goals

- Component only covers, captured automatically, for all 54 component types.
- Correct links first. A cover is only as good as the page behind it.
- One command that can be rerun safely, by system, by component, or for all.
- A wrong cover is worse than no cover.

## Not goals

- Screenshots of whole docs pages. Decided against on 2026-12-25.
- 100% coverage. Sites that block bots or have no live demo keep the placeholder.
- Opening overlays such as Dialog or Tooltip by clicking. Possible later.
- Gallery redesign, or finding links for the 88 systems that have none today.

## What we know (checked 2026-12-25)

Links, from a plain HTTP check of all 1,714:

- 120 are broken, and 106 of those come from four systems.
- About 140 have suspicious paths. Some are not components, such as
  `vercel.com/blog/support-form`. Others may be valid.
- Visa links are correct, but the first visit in a new browser session
  redirects to `/welcome/`. The second visit works.

Capture, from a throwaway test:

- One rule per site gave 21 clean covers out of 24 on Primer, Mesh and
  Mantine, across 8 component types each.
- The misses: one blank, one with the site header overlapping, one not found.
- Braid and Helios have no obvious shared demo box. They need custom rules.

## Approaches

| Approach | Tradeoff | Result |
|---|---|---|
| Guess the demo on every page | No setup, but fails differently on each page | Current pipeline: 16 of 28 usable |
| Screenshot the docs page | Reliable, but busy and not the wanted look | Rejected |
| **One rule per site** | About 67 rules to write and maintain | **Picked** |

It works because a site normally builds all its component pages from one
template, so the demo sits in the same kind of box on each page.

## Design

### 1. Site rules: `scripts/covers/sites.ts`

One entry per system, holding both link and capture settings:

```ts
"github-primer": {
  demo: "[class*='ComponentExample__preview']",
},
"visa-product-design-system": {
  demo: "...",
  visitTwice: true,
},
"vercel": {
  demo: "...",
  allowPaths: ["/geist/"],
},
"gov-uk-design-system": {
  docsUrl: "https://design-system.service.gov.uk/components/",
  demo: "...",
},
```

Optional extras: `frame` when the demo is inside an iframe, `hide` for banners
and sticky headers, `skip` with a reason, and per component overrides.
Selectors avoid generated class names where a stable option exists.

### 2. Links: update `scripts/build-component-urls.ts`

- Use `docsUrl` as the crawl start when set, and drop links outside `allowPaths`.
- Known replacements:

| System | New location |
|---|---|
| Spectrum | `spectrum.adobe.com/web/rsp/components/` |
| Morningstar | `design.morningstar.com/systems/product/components/` |
| GOV.UK | `design-system.service.gov.uk/components/` |
| Adjust Atlas | Unknown. Its domain redirects elsewhere. Find new docs or drop it |

- Rebuild only the affected systems, so healthy links do not change.
- Compare counts before and after. Removing wrong links lowers the numbers
  shown in the gallery, which is correct.

### 3. Capture: `scripts/covers/capture.ts`

For each link, in one browser session per system:

1. Open the page, twice when `visitTwice` is set.
2. Check it is the right page: loaded, still on that component's path, and
   naming the component in its title or a heading.
3. Hide banners and sticky headers, then wait for the demo to render.
4. Capture the first visible demo box.
5. Reject it if blank, tiny, or mostly text.
6. Trim and center it with the existing `normalizeCover` logic, then save webp.

At most 2 pages at a time per site. Respect `robots.txt`, and never work
around bot blocking.

```bash
npm run covers -- --system github-primer
npm run covers -- --component button
npm run covers            # everything not done yet
npm run covers -- --system github-primer --force
```

### 4. Results: `scripts/output/covers.json`

One record per link: status, reason, image path, background color and date.
Statuses: `ok`, `wrong-page`, `dead`, `blocked`, `no-demo`, `rejected`.
Saved after every page, so a crashed run continues where it stopped. Records
with `ok` are skipped unless `--force` is used.

Images go to `public/component-covers/<systemId>/<component>.webp`. The 39
existing covers average about 11 KB, so a full set should be around 20 MB.

### 5. Review

Each run writes one contact sheet per system to a gitignored folder. Bad
covers are listed in a `reject` list in the site rule, so reruns respect it.

### 6. Gallery: `lib/component-relationships.ts`

Add `covers.json` as the last source. Existing covers always win. No visual
changes; cards without a cover keep the placeholder.

## Rollout

1. **Links:** fix the broken systems and remove links that are not components.
2. **Pilot, 10 systems:** Primer, Mesh, Mantine, Braid, Helios, Spectrum,
   Morningstar, Visa, GOV.UK and Ant Design. This mixes easy, hard and
   recently fixed sites.
3. **Decision point:** continue if at least 70% of pilot links give a good
   cover after review. If not, stop and rethink before writing more rules.
4. **The rest,** starting with systems that have the most components.
5. **Cleanup:** remove the old capture pipeline once the new one replaces it.
   Ask first, because part of it is gitignored and has no backup.

## Checks

- Small self check for the pure logic: right page test, blank image test, and
  path filter.
- `npm run lint`, `npm run check:filters` and `npm run build` pass.
- Pilot contact sheets reviewed by a person before the full run.

## Risks

- **Redesigns break rules.** A rerun reports `no-demo` for that whole site, so
  the broken rule is easy to spot.
- **Some sites will not fit one rule.** Use overrides, or skip with a reason.
- **Animated or slow demos** may capture half drawn. The blank check catches
  empty ones; review catches the rest.

## Calls made in this doc

Correct any of these: the 70% pilot bar, the 10 pilot systems, existing covers
always winning, and not opening overlays in this version.
