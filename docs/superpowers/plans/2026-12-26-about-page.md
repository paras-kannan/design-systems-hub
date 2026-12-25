# About Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a static `/about` page and point the site's About links at it.

**Architecture:** One server component page in the App Router with a CSS module, reusing `SiteHeader`, `SiteFooter` and `ButtonLink`. No data, no client code.

**Tech Stack:** Next.js 16 App Router, CSS Modules, lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-26-about-page-design.md`

## Global Constraints
- No new dependencies.
- Copy uses no dashes (no em or en dashes, no hyphen used as a dash).
- Feedback URL `https://tally.so` lives in one constant `FEEDBACK_URL` in `app/about/page.tsx`.
- Portfolio `https://paraskannan.com`, GitHub `https://github.com/parasulike`.
- External links open in a new tab with `rel="noopener noreferrer"` and an `ArrowUpRight` icon, as in `SiteHeader`.

## Review Focus
- Narrow screens (375px): buttons wrap, no horizontal scroll.
- Keyboard: every link reachable and has visible text (no icon-only links).
- Header "About" is an internal `Link`, so no external arrow icon remains on it.
- Page has its own `<title>`: "About · Design Codex".
- Placeholder Tally link must be easy to find and swap (single constant).

---

### Task 1: About page and links

**Files:**
- Create: `app/about/page.tsx`, `app/about/page.module.css`
- Modify: `components/SiteHeader.tsx` (About link), `components/SiteFooter.tsx` (add About link)

**Interfaces:**
- Consumes: `SiteHeader` (no props), default export `SiteFooter`, `ButtonLink` from `@/components/Button` (`href`, `target`, `hierarchy`, `trailingIcon`).
- Produces: route `/about`.

- [ ] **Step 1: Build `app/about/page.tsx`** with `metadata` (title "About · Design Codex") and four sections from the spec: Why it exists, What's inside, Who made it (bio below, Portfolio and GitHub buttons), Feedback (Share feedback button to `FEEDBACK_URL`).

Bio copy (author to edit):
> I'm Paras Kannan, a Staff UX Designer working on enterprise products and design systems. I like turning complex things into simple tools, and Design Codex is one of them. I also make Figma plugins and design system templates.

- [ ] **Step 2: Style in `page.module.css`** reusing tokens from `app/components/[slug]/page.module.css` (`.main`, `.section` border-top rhythm, `--gray-muted`).

- [ ] **Step 3: Update links.** Header About becomes `<Link href="/about">About</Link>`; footer gets `<Link href="/about">About</Link>` before GitHub.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit` → no output.
Run: `curl -s -o /dev/null -w '%{http_code}' localhost:3000/about` → `200`.
Run: `curl -s localhost:3000/about | grep -c 'tally.so\|paraskannan.com\|github.com/parasulike'` → `3` or more.
Run: `grep -nP '[\x{2013}\x{2014}]' app/about/page.tsx` → no output.
Screenshot `/about` at 1280px and 375px and check Review Focus items.

- [ ] **Step 5: Commit** only when the user asks.
