import { writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import buttonScreenshotsJson from "./output/button-screenshot-test.json";
import coverScreenshotsJson from "./output/cover-screenshot-matches.json";

const RESULT_PATH = path.join(process.cwd(), "scripts", "output", "preview-backgrounds.json");
const CORNER_SIZE = 10;

function toHex(value: number): string {
  return Math.round(value).toString(16).padStart(2, "0");
}

// Corner pixels are almost always the page/demo background, not the
// component itself, since screenshots are cropped with padding around it.
async function cornerColor(absPath: string): Promise<string | null> {
  const image = sharp(absPath);
  const { width, height } = await image.metadata();
  if (!width || !height) return null;
  const size = Math.min(CORNER_SIZE, width, height);

  const { channels } = await image
    .clone()
    .extract({ left: 0, top: 0, width: size, height: size })
    .stats();

  const [r, g, b] = channels;
  return `#${toHex(r.mean)}${toHex(g.mean)}${toHex(b.mean)}`;
}

async function main() {
  const screenshotPaths = new Set<string>();
  for (const entry of buttonScreenshotsJson as Array<{ screenshotPath: string | null }>) {
    if (entry.screenshotPath) screenshotPaths.add(entry.screenshotPath);
  }
  for (const entry of (coverScreenshotsJson as { matches: Array<{ file: string }> }).matches) {
    screenshotPaths.add(`/screenshots/${encodeURIComponent("components cover")}/${encodeURIComponent(entry.file)}`);
  }

  const result: Record<string, string> = {};
  for (const relPath of screenshotPaths) {
    const absPath = path.join(process.cwd(), "public", decodeURIComponent(relPath));
    try {
      const color = await cornerColor(absPath);
      if (color) result[relPath] = color;
    } catch (err) {
      console.error(relPath, (err as Error).message);
    }
  }

  await writeFile(RESULT_PATH, JSON.stringify(result, null, 2) + "\n");
  console.log(`Wrote ${RESULT_PATH} (${Object.keys(result).length}/${screenshotPaths.size} colors)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
