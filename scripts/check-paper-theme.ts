// Checks the warm paper theme across the site.
//   npm run check:theme            (dev server on localhost:3000)
//   npm run check:theme -- http://localhost:3001
import { chromium, type Page } from "playwright";

const base = process.argv[2] ?? "http://localhost:3000";
const failures: string[] = [];
const expect = (ok: boolean, message: string) => { if (!ok) failures.push(message); };

const style = (page: Page, selector: string, prop: string) =>
  page.$eval(selector, (el, prop) => getComputedStyle(el).getPropertyValue(prop), prop);

function luminance(rgb: string) {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  const paper = await style(page, "body", "background-color");
  expect(paper === "rgb(251, 248, 244)", `/ body background is ${paper}, expected paper`);
  expect((await style(page, "body", "font-family")).includes("Geist"), "/ body font is not Geist");
  expect((await style(page, "footer", "background-color")) !== "rgb(255, 255, 255)", "/ footer is still white");
  const eyebrow = await style(page, "header [class*='eyebrow']", "color");
  const ratio = contrast(eyebrow, paper);
  expect(ratio >= 4.5, `/ hero eyebrow contrast ${ratio.toFixed(2)} is below 4.5`);

  // Cards lift on hover, unless the visitor asked for reduced motion.
  const stat = "[class*='statCard']";
  await page.hover(stat);
  await page.waitForTimeout(400);
  expect((await style(page, stat, "transform")) !== "none", "/ stat card does not lift on hover");

  const calm = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  await calm.goto(`${base}/`, { waitUntil: "networkidle" });
  await calm.hover(stat);
  await calm.waitForTimeout(400);
  expect((await style(calm, stat, "transform")) === "none", "/ stat card moves despite reduced motion");
  await calm.close();

  const phone = await browser.newPage({ viewport: { width: 375, height: 800 } });
  await phone.goto(`${base}/`, { waitUntil: "networkidle" });
  expect(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "/ scrolls sideways at 375px");
  await phone.close();

  // Every page is on the theme now.
  for (const path of ["/design-systems", "/design-systems/github-primer", "/components", "/components/button", "/about"]) {
    await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
    const bg = await style(page, "body", "background-color");
    expect(bg === "rgb(251, 248, 244)", `${path} body background is ${bg}, expected paper`);
    expect((await style(page, "body", "font-family")).includes("Geist"), `${path} font is not Geist`);
  }

  await browser.close();
  if (failures.length) {
    console.error(failures.map((f) => `FAIL ${f}`).join("\n"));
    process.exit(1);
  }
  console.log("theme checks passed");
}

main().catch((error) => { console.error(error); process.exit(1); });
