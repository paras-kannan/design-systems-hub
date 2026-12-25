import assert from "node:assert/strict";
import sharp from "sharp";
import { isAllowed, isRightPage, robotsAllows } from "./checks";
import { normalizeCover } from "./normalize-cover";
import { SITES } from "./sites";

async function main() {
  assert.equal(isAllowed("https://vercel.com/blog/support-form", SITES.vercel), false);
  assert.equal(isAllowed("https://vercel.com/geist/button", SITES.vercel), true);
  assert.equal(isAllowed("https://www.gov.uk/components/button/", SITES["gov-uk-design-system"]), false);
  assert.equal(isAllowed("https://example.com/anything", undefined), true);

  const visa = { requested: "https://design.visa.com/components/button/", name: "Button" };
  assert.equal(isRightPage({ ...visa, final: "https://design.visa.com/welcome/", title: "Welcome", headings: ["Powering progress"] }), false);
  assert.equal(isRightPage({ ...visa, final: "https://design.visa.com/components/button/?version=7.0.0", title: "Button | Visa", headings: [] }), true);
  assert.equal(isRightPage({ ...visa, final: visa.requested, title: "404", headings: ["Not found"] }), false);
  assert.equal(isRightPage({ ...visa, final: visa.requested, title: "Visa", headings: ["Checkbox"] }), false);
  assert.equal(isRightPage({ requested: "https://x.dev/core/text-input", final: "https://x.dev/core/text-input", title: "TextInput", headings: [], name: "Text input" }), true);

  const canvas = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#ffffff" } });
  const shape = await sharp({ create: { width: 80, height: 32, channels: 3, background: "#0055ff" } }).png().toBuffer();
  assert.equal(await normalizeCover(await canvas(400, 200).png().toBuffer()), null);
  assert.equal(await normalizeCover(await canvas(10, 5).png().toBuffer()), null);

  // A bordered box: border goes, background is the inside color, shape is kept whole.
  const border = Buffer.from('<svg width="400" height="200"><rect x="1" y="1" width="398" height="198" rx="12" fill="#ffffff" stroke="#c0c8d0" stroke-width="2"/></svg>');
  const empty = await canvas(400, 200).composite([{ input: border }]).png().toBuffer();
  assert.equal(await normalizeCover(empty), null);
  const cover = await normalizeCover(await sharp(empty).composite([{ input: shape, left: 160, top: 84 }]).png().toBuffer());
  assert.equal(cover?.background, "#ffffff");
  const { info } = await sharp(cover!.webp).trim({ threshold: 40 }).toBuffer({ resolveWithObject: true });
  assert.ok(Math.abs(info.width - 80) <= 2 && Math.abs(info.height - 32) <= 2, `shape was cut: ${info.width}x${info.height}`);

  const robots = "User-agent: BadBot\nDisallow: /\n\nUser-agent: *\nDisallow: /private\nAllow: /private/docs";
  assert.equal(robotsAllows(robots, "https://x.dev/components/button"), true);
  assert.equal(robotsAllows(robots, "https://x.dev/private/a"), false);
  assert.equal(robotsAllows(robots, "https://x.dev/private/docs/a"), true);
  console.log("cover checks passed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
