# Visual refresh: warm paper, ink and violet

## Intent
The site reads like a wireframe: Arial, white on white, gray outlines, one blue. The author wants visitors (designers and developers) to feel the site is **minimal but exciting**. Calm, editorial surfaces, with color and motion that make browsing feel alive.

## Decisions made with the author
- Direction: **Warm paper and ink** (picked over Ink and spark, Soft color fields, Dark canvas and three other blends, from browser mockups).
- Accent: **Violet** (picked over terracotta and forest green, because it cannot be confused with the green, amber and red health signals).
- Rollout: **page by page**, homepage first as the proof. The author reviews each page in the browser before the next one starts.

## Goals
- Warm paper background, white cards floating on it, near-black ink, violet accent used sparingly.
- A real typeface (Geist) instead of Arial.
- Interaction that feels alive: card lift, button press, fade-up on load.
- Logos and component screenshots stay full color and stand out more.

## Non-goals
- No layout or content changes, no new sections, no new features.
- No dark mode.
- No CSS framework or UI kit (Tailwind etc.).

## Anti-goals (failure even if it works)
- Color everywhere: the accent shows on hero glow, links, tags, hover edge and focus only.
- Violet that reads like a status: health stays green, amber and red.
- Motion that gets in the way: outside the homepage hero nothing loops, nothing delays reading; all motion off under `prefers-reduced-motion`.
- Text that fails WCAG AA contrast.

## Palette (tokens)
| Role | Value |
|---|---|
| Paper (page background) | `#fbf8f4` |
| Card surface | `#ffffff` |
| Warm edge (card outline) | `#efe9e1`, hover `#e3dacd` |
| Subtle surface (thumbnail wells) | `#f6f1ea` |
| Ink (text, primary button) | `#1c1a17` |
| Muted text | `#6b655c` |
| Violet (glow, hover edge, focus ring) | `#6d5cff` |
| Violet ink (links, tag text) | `#4a3bd6` |
| Soft violet (tag background) | `#ece9ff` |
| Hero glow | radial gradient of `#b9b0ff80` fading to transparent |
| Health: active / slowing / stale | `#e3f4ea` on `#1d6b43`, `#fdf0dc` on `#8a5300`, `#fbe4e1` on `#a8321f` |

## Type
Geist Sans for all text, loaded through Next's font loader (read `node_modules/next/dist/docs/` first; this Next version differs from older ones). Headings get tighter letter spacing (about `-0.03em` on large sizes).

## Interaction
- Cards: lift about 4px and gain a soft warm shadow on hover, 250ms ease-out (existing `--motion-*` and `--ease-out` tokens).
- Buttons: press down slightly on click; primary buttons are black pills, secondary outlined.
- Sections fade up once as they load (existing `fadeInUp` keyframe).
- Focus ring: violet.
- `prefers-reduced-motion: reduce` turns all of it off.

## Where the excitement lives
The homepage hero is the big moment (author decision). Its existing looping animations stay: the trace lines (`traceHorizontal`, `traceVertical`) and the logo reveal cycle. The author left the hero's color open to play with: the builder may bring violet and soft tints into the traces, glow and logo field, as long as the rest of the page stays calm. Browsing pages stay calm, and excitement there comes from hover and motion on cards.

## Rollout mechanism
Page by page means old and new styles coexist for a while. The new palette is defined as a theme class (for example `.paper`) that overrides the existing tokens (`--background`, `--border`, `--atlas`, `--gray-muted` and so on) inside it. Each finished page's root opts into the class; untouched pages look exactly as today. Shared pieces (header, button, card) are restyled through tokens, so they pick up the new look on any page that opts in. When every page is done, the class values move into `:root` and the class goes away.

The footer lives in the root layout, outside the pages. It switches with the last page (or earlier if the author asks).

## Builder calls (settled after review)
- **Two violet tokens.** `--atlas` keeps meaning the decorative violet `#6d5cff` (glow, hover edge, focus ring, button fills). A new `--atlas-ink` `#4a3bd6` is used wherever violet is text (eyebrows, links, tag text), so small text passes AA. Every component reading `--atlas` for text switches to `--atlas-ink` when its page is themed.
- **Font scoped like the colors.** Geist is loaded once, but its CSS variable is applied by the theme class, so untouched pages keep Arial until their turn.
- **No seams on themed pages.** When a page opts in, the body background and footer go paper too on that page (via `body:has(.paper)`), so the page is reviewed as a whole.

## Page order
1. **Homepage** (proof): hero, stats, featured systems, "Inside a design system" cards.
2. Design systems catalog.
3. System detail page.
4. Components grid and component detail page.
5. About page.
6. Fold the theme into `:root`, retint the component illustrations (`ComponentSpecimen`, 120 hardcoded colors), switch the footer.

Each page is its own plan and its own review in the browser.

## Constraints
- Next.js 16 App Router with CSS Modules; follow the existing token approach in `app/globals.css`.
- No new dependencies beyond the font.
- Copy is unchanged; any new copy uses no dashes.

## Left to the builder
Exact shadow values, spacing tweaks inside cards, and which elements on each page get the fade-up, within the anti-goals above.
