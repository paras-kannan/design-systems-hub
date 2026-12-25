// Captures component covers using the per site rules in sites.ts.
//   npm run covers -- --system github-primer
//   npm run covers -- --component button
//   npm run covers -- --system github-primer --force
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { chromium, type Browser, type BrowserContext, type ElementHandle, type Frame, type Page } from "playwright";
import sharp, { type OverlayOptions } from "sharp";
import validationJson from "../output/component-url-validation.json";
import { isRightPage, robotsAllows } from "./checks";
import { normalizeCover } from "./normalize-cover";
import { SITES, type SiteRule } from "./sites";

type Link = { systemId: string; canonicalComponentId: string; matchedComponentName: string; componentUrl: string };
type Status = "ok" | "wrong-page" | "dead" | "blocked" | "no-demo" | "rejected";
type Outcome = { status: Status; reason?: string; image?: string; background?: string };
type CoverRecord = Outcome & { url: string; date: string };

const ROOT = process.cwd();
const RESULTS_PATH = path.join(ROOT, "scripts", "output", "covers.json");
const REVIEW_DIR = path.join(ROOT, "scripts", "output", "cover-review");
const SITES_AT_ONCE = 5;
const PAGES_PER_SITE = 2;
const PAUSE_MS = 500;
const MAX_BOXES = 4;
const USER_AGENT_ROBOTS = "Mozilla/5.0 (compatible; cover-capture)";

const { values: args } = parseArgs({
  options: { system: { type: "string" }, component: { type: "string" }, force: { type: "boolean", default: false } },
});

const records: Record<string, CoverRecord> = existsSync(RESULTS_PATH) ? JSON.parse(readFileSync(RESULTS_PATH, "utf8")) : {};
const keyOf = (link: Link) => `${link.systemId}::${link.matchedComponentName}`;
const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const imagePath = (link: Link) => `/component-covers/${link.systemId}/${slugOf(link.matchedComponentName)}.webp`;

function save(link: Link, outcome: Outcome) {
  records[keyOf(link)] = { ...outcome, url: link.componentUrl, date: new Date().toISOString().slice(0, 10) };
  const sorted = Object.fromEntries(Object.entries(records).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(RESULTS_PATH, JSON.stringify(sorted, null, 2) + "\n");
  console.log(`${outcome.status.padEnd(10)} ${keyOf(link)}${outcome.reason ? ` (${outcome.reason})` : ""}`);
}

async function inBatches<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}

async function visit(page: Page, url: string) {
  const response = await page.goto(url, { waitUntil: "load", timeout: 25000 });
  await page.waitForLoadState("networkidle", { timeout: 1500 }).catch(() => undefined);
  return response;
}

// Headers and banners that float over the page would end up inside the crop.
// Anything inside a demo box is left alone.
async function hideOverlays(target: Page | Frame, demo: string, css?: string) {
  const frames = "frames" in target ? target.frames() : [target, ...target.childFrames()];
  if (css) await Promise.all(frames.map((frame) => frame.addStyleTag({ content: css }).catch(() => undefined)));
  await target.evaluate((demo) => {
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      if (!["fixed", "sticky"].includes(getComputedStyle(element).position)) continue;
      if (element.closest(demo) || element.querySelector(demo)) continue;
      element.style.setProperty("visibility", "hidden", "important");
    }
  }, demo);
}

async function capture(context: BrowserContext, link: Link, rule: SiteRule): Promise<Outcome> {
  const demo = rule.components?.[link.matchedComponentName]?.demo ?? rule.demo!;
  const page = await context.newPage();
  try {
    const response = await visit(page, link.componentUrl);
    const status = response?.status() ?? 0;
    if ([401, 403, 429].includes(status)) return { status: "blocked", reason: `http ${status}` };
    if (status >= 400) return { status: "dead", reason: `http ${status}` };

    let target: Page | Frame = page;
    // "a >> b" means frame b inside frame a.
    for (const selector of rule.frame?.split(" >> ") ?? []) {
      const handle: ElementHandle | null = await target.waitForSelector(selector, { timeout: 8000 }).catch(() => null);
      const frame: Frame | null | undefined = await handle?.contentFrame();
      if (!frame) return { status: "no-demo", reason: "docs frame missing" };
      target = frame;
    }
    const boxes = target.locator(demo).filter({ visible: true });
    await boxes.first().waitFor({ timeout: 4000 }).catch(() => undefined);
    // Some sites only render a demo once it is scrolled near.
    for (let step = 0; step < 10 && (await boxes.count()) === 0; step++) {
      await page.mouse.move(640, 450);
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(400);
    }

    const headings = await target.locator("h1, h2").evaluateAll((all) => all.slice(0, 12).map((h) => h.textContent ?? ""));
    if (!isRightPage({ requested: link.componentUrl, final: page.url(), title: await page.title(), headings, name: link.matchedComponentName })) {
      return { status: "wrong-page", reason: page.url() };
    }

    const count = Math.min(await boxes.count(), MAX_BOXES);
    if (count === 0) return { status: "no-demo" };
    await hideOverlays(page, rule.frame?.split(" >> ")[0] ?? demo, rule.css);
    if (target !== page) await hideOverlays(target, demo, rule.css);

    // The first box is the basic example. Later ones are only a fallback.
    let reason = "";
    for (let i = 0; i < count; i++) {
      const box = boxes.nth(i);
      await box.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => undefined);
      await page.waitForTimeout(900 + (rule.wait ?? 0));
      const textOnly = await box.evaluate((element) =>
        (element.textContent ?? "").trim().length > 400 && !element.querySelector("button, input, select, textarea, img, svg, iframe, table, [role]"));
      if (textOnly) { reason = "text"; continue; }
      // Frames that loaded after the first pass need the CSS too.
      if (rule.css) await hideOverlays(page, rule.frame?.split(" >> ")[0] ?? demo, rule.css);
      const png = await box.screenshot({ animations: "disabled", timeout: 10000 });
      const cover = await normalizeCover(png);
      if (!cover) { reason = "blank"; continue; }

      const image = imagePath(link);
      const file = path.join(ROOT, "public", image);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, cover.webp);
      return { status: "ok", image, background: cover.background };
    }
    return { status: "rejected", reason };
  } catch (error) {
    return { status: "no-demo", reason: (error as Error).message.split("\n")[0] };
  } finally {
    await page.close();
  }
}

// One labeled image per system, so a person can check a whole site at a glance.
async function contactSheet(systemId: string, links: Link[]) {
  const cells = await Promise.all(links.map(async (link) => {
    const record = records[keyOf(link)];
    const label = `${link.matchedComponentName}${record?.status === "ok" ? "" : ` [${record?.status ?? "not run"}]`}`;
    const cell = sharp({ create: { width: 300, height: 220, channels: 3, background: "#bbbbbb" } });
    const parts: OverlayOptions[] = [{ input: Buffer.from(`<svg width="300" height="24"><text x="6" y="17" font-family="Arial" font-size="13" font-weight="700">${label}</text></svg>`), left: 0, top: 0 }];
    if (record?.status === "ok") parts.push({ input: await sharp(path.join(ROOT, "public", record.image!)).resize(290, 190, { fit: "inside" }).toBuffer(), left: 5, top: 26 });
    return cell.composite(parts).png().toBuffer();
  }));
  mkdirSync(REVIEW_DIR, { recursive: true });
  await sharp({ create: { width: 1800, height: 220 * Math.ceil(cells.length / 6), channels: 3, background: "#ffffff" } })
    .composite(cells.map((input, i) => ({ input, left: (i % 6) * 300, top: Math.floor(i / 6) * 220 })))
    .png().toFile(path.join(REVIEW_DIR, `${systemId}.png`));
}

async function runSystem(browser: Browser, systemId: string, links: Link[]) {
  const rule = SITES[systemId];
  const robots = await fetch(new URL("/robots.txt", links[0].componentUrl), { headers: { "user-agent": USER_AGENT_ROBOTS }, signal: AbortSignal.timeout(8000) })
    .then((response) => (response.ok ? response.text() : ""), () => "");
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "en-US", deviceScaleFactor: 3, reducedMotion: "reduce" });
  if (rule.visitTwice) {
    const page = await context.newPage();
    await visit(page, links[0].componentUrl).catch(() => undefined);
    await page.close();
  }
  // Forget covers for links that no longer exist.
  const current = new Set(links.map(keyOf));
  for (const key of args.component ? [] : Object.keys(records)) {
    if (!key.startsWith(`${systemId}::`) || current.has(key)) continue;
    const { image } = records[key];
    if (image) rmSync(path.join(ROOT, "public", image), { force: true });
    delete records[key];
  }
  // Being told to slow down ends this site for the run and keeps earlier covers.
  let stopped = false;
  await inBatches(links, PAGES_PER_SITE, async (link) => {
    if (rule.reject?.includes(link.matchedComponentName)) {
      rmSync(path.join(ROOT, "public", imagePath(link)), { force: true });
      return save(link, { status: "rejected", reason: "review" });
    }
    if (records[keyOf(link)]?.status === "ok" && !args.force) return;
    if (!robotsAllows(robots, link.componentUrl)) return save(link, { status: "blocked", reason: "robots.txt" });
    if (stopped) return;
    const outcome = await capture(context, link, rule);
    // The run was interrupted. That says nothing about the page.
    if (!browser.isConnected() || outcome.reason?.includes("has been closed")) return;
    if (outcome.reason === "http 429") {
      if (!stopped) console.warn(`${systemId}: rate limited, stopping. Run it again later.`);
      stopped = true;
      return;
    }
    save(link, outcome);
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  });
  await context.close();
  await contactSheet(systemId, links);
}

async function main() {
  const systems = args.system?.split(",");
  const missing = systems?.filter((id) => !SITES[id]?.demo) ?? [];
  if (missing.length > 0) throw new Error(`No demo rule in sites.ts for: ${missing.join(", ")}`);

  // The same page can match several component types. It only needs one capture.
  const bySystem = new Map<string, Map<string, Link>>();
  for (const link of (validationJson as { relationships: Link[] }).relationships) {
    const rule = SITES[link.systemId];
    if (!rule?.demo || rule.skip || (systems && !systems.includes(link.systemId))) continue;
    if (args.component && link.canonicalComponentId !== args.component) continue;
    if (!bySystem.has(link.systemId)) bySystem.set(link.systemId, new Map());
    bySystem.get(link.systemId)!.set(keyOf(link), link);
  }

  const browser = await chromium.launch();
  await inBatches([...bySystem], SITES_AT_ONCE, ([id, links]) => runSystem(browser, id, [...links.values()]));
  await browser.close();

  for (const [id, links] of bySystem) {
    const good = [...links.keys()].filter((key) => records[key]?.status === "ok").length;
    console.log(`${id}: ${good}/${links.size}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
