# About page

## Intent
Replace the header and footer "About" links, which point to the GitHub repo, with a real `/about` page that explains why Design Codex exists, introduces the author, and asks visitors for feedback.

## Goals
- Explain the site's purpose to visitors in plain words (adapted from the README "Why this exists").
- Short author intro with links to the portfolio (https://paraskannan.com) and GitHub (https://github.com/parasulike).
- Feedback call to action at the end, linking to a Tally form.

## Non-goals
- Built-in form, analytics, contact email, other social links.

## Constraints
- Static page, reuse SiteHeader, SiteFooter, ButtonLink and existing CSS tokens. No new dependencies.
- Copy uses no dashes.
- Tally form does not exist yet: placeholder `https://tally.so`, kept in one constant.

## Approaches
1. Static `/about` page (picked): linkable from the portfolio, matches existing pages.
2. Built-in feedback form: needs a backend the site does not have.
3. Modal or homepage section: hard to link to directly.

## Page
1. Title "About Design Codex".
2. Why it exists: other directories list logos; this one shows whether a system is alive and how systems build and name the same component.
3. What's inside: design systems with health data; components compared across systems with real screenshots.
4. Who made it: author bio (draft, author to edit) and Portfolio and GitHub buttons.
5. Feedback: one line plus "Share feedback" button to Tally.

## Links
- Header "About" goes to `/about` (was the repo).
- Footer gains an "About" link to `/about`; its existing "GitHub" link stays, since it is labeled GitHub. (Builder call.)

## Left to the builder
Exact spacing and type, reusing the component detail page styles.
