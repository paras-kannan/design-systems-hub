<div align="center">

# Design Codex

**Explore the design systems behind great products.**

**[Visit the live site](https://design-systems-hub.vercel.app)**

A free, open catalog of 150+ public design systems. Compare their components side by side, see real screenshots from each system's docs, and find out which systems are still alive before you build on them.

![Design Codex homepage](docs/screenshots/home.png)

[Live site](https://design-systems-hub.vercel.app) · [About](#about) · [Features](#features) · [Run it locally](#run-it-locally) · [Contributing](#contributing) · [Feedback](https://tally.so/r/xVZLLy)

</div>

## About

There are already good directories of design systems. Most of them stop at a logo and a link. You still have to open every system yourself to answer the questions that matter:

- Is it still maintained, or did the team move on?
- Does it ship React, Figma files, design tokens, accessibility guidance?
- What does its Button, Modal or Date picker actually look like?
- What does this system call the component I'm looking for?

Design Codex answers those on one page. It is built for designers and developers who research design systems, start a new one, or pick one to adopt.

## Features

### Browse 150+ design systems

Filter by resources (Figma, React, tokens, GitHub), technology, guidance and what each system is best suited for. Every card shows a maintenance signal, so abandoned systems are easy to spot.

![Design systems catalog](docs/screenshots/systems.png)

### Compare components across systems

52 common components, each with real screenshots captured from 46 design systems' own documentation. Open Button and see how 44 systems build it, then jump straight to their docs.

![Button across design systems](docs/screenshots/component-covers.png)

### Live health data

Stars, last commit, open issues, latest release and weekly npm downloads are pulled from GitHub, npm and Bundlephobia. A scheduled GitHub Action refreshes the data every day.

### Naming help

Systems often call the same thing by different names (Dialog, Modal, Sheet). Each component page lists the names used, so you know what to search for in docs and Figma libraries.

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) App Router, React 19, TypeScript |
| Styling | CSS Modules with design tokens, Geist font |
| Data | Versioned JSON in `data/`, refreshed by a daily GitHub Action |
| Screenshots | [Playwright](https://playwright.dev) capture pipeline with per site rules |
| Icons | [lucide](https://lucide.dev), [Simple Icons](https://simpleicons.org) |

## Run it locally

Requires Node.js 20 or newer.

```bash
git clone https://github.com/parasulike/design-systems-hub.git
cd design-systems-hub
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | Lint the codebase |
| `npm run check:filters` | Validate catalog filters |
| `npm run check:theme` | Check theme, contrast and motion in a real browser |
| `npm run check:covers` | Validate component screenshot data |
| `npm run fetch-live-data` | Refresh GitHub and npm health data (set `GITHUB_TOKEN` to avoid rate limits) |
| `npm run covers` | Capture component screenshots from design system docs |

## Project structure

```
design-systems-hub/
├── app/          Pages (Next.js App Router) and global styles
├── components/   Shared React components and CSS Modules
├── data/         Catalog source of truth and generated live data
├── lib/          Catalog assembly, filtering, health and types
├── public/       Logos, icons and component screenshots
├── scripts/      Data refresh, screenshot capture and checks
├── docs/         Research, specs and plans
├── api/          Experimental API, not used by the site
└── db/           Experimental database migrations
```

`lib/catalog.ts` is the single entry point for catalog data. The `api/` service is experimental; read `api/README.md` before touching it.

## How the data is collected

- Catalog entries are curated by hand and checked against each system's public site.
- Health data comes from the public GitHub, npm and Bundlephobia APIs.
- Component screenshots are captured from public documentation pages. The capture script respects `robots.txt`, runs slowly, and stops on a site as soon as it is rate limited.

## Contributing

Contributions are welcome, especially:

- Adding a design system that is missing
- Fixing wrong links, names or metadata
- Reporting a broken or outdated screenshot

Please open an issue first for anything larger than a small fix, so we can agree on the approach. Before opening a pull request, run:

```bash
npm run lint && npm run check:filters && npm run build
```

## Feedback

Tried Design Codex? [Share what you think](https://tally.so/r/xVZLLy). It takes 30 seconds. If you find it useful, a star on this repo helps others find it.

## Disclaimer

Design Codex is an independent project. It is not affiliated with or endorsed by any company or design system listed. All product names, logos and screenshots belong to their respective owners and are shown for reference and comparison only. If you own a listed system and want something changed or removed, please [open an issue](https://github.com/parasulike/design-systems-hub/issues).

## License

Code is released under the [MIT License](LICENSE). Logos, product names and screenshots of listed design systems belong to their owners and are not covered by it.

## Author

Made by [Paras Kannan](https://paraskannan.com), Staff UX Designer. Find more on [GitHub](https://github.com/parasulike).
