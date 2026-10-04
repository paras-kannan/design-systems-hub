import path from "node:path";
import sharp from "sharp";
import { detectSourceBackground, sharpBackground } from "./detect-background";
import { withTimeout } from "./types";

export const CROP_PADDING = 24;

// Fixed output canvas: every button cover ends up this size, so covers sit at
// a consistent visual scale in a grid regardless of the source site's actual
// pixel dimensions for its demo. Buttons don't vary drastically in real size,
// so we deliberately do NOT let the canvas grow to fit an oversized capture -
// oversized captures are far more likely to be a mis-selected wrapper than an
// actually giant button (score-candidates.ts already rejects the worst
// offenders before we get here; this is the presentation-layer backstop).
const COVER_WIDTH = 420;
const COVER_HEIGHT = 260;
const MAX_CONTENT_WIDTH = COVER_WIDTH - CROP_PADDING * 2;
const MAX_CONTENT_HEIGHT = COVER_HEIGHT - CROP_PADDING * 2;
const MAX_UPSCALE = 1; // preserve the source component's captured pixel size

export async function waitForStableRender(page: import("playwright").Page, handle?: import("playwright").ElementHandle<Element>) {
  // If the candidate lives inside an iframe (e.g. a Storybook demo embed),
  // waiting for the OUTER page's fonts/animation-frames tells us nothing
  // about whether that iframe's own content has actually painted yet - the
  // DOM node can exist before Chromium has drawn any pixels into that frame,
  // producing a blank screenshot even though the element is "visible" by
  // bounding-box checks. Resolve and wait on the frame that actually owns it.
  const ownerFrame = handle ? await handle.ownerFrame().catch(() => null) : null;
  const target = ownerFrame ?? page;

  await withTimeout(target.evaluate(() => document.fonts?.ready).catch(() => undefined), 5000, undefined);
  await withTimeout(
    target.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }).catch(() => undefined),
    2000,
    undefined,
  );
  // Also settle the outer page if the candidate is in a nested frame - the
  // frame itself painting doesn't guarantee the outer page has finished
  // compositing it into the final rendered output.
  if (ownerFrame) {
    await withTimeout(
      page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }).catch(() => undefined),
      1500,
      undefined,
    );
  }
}

export async function waitForStableLayout(handle: import("playwright").ElementHandle<Element>) {
  await handle.evaluate(async (el) => {
    const rect = () => {
      const box = (el as Element).getBoundingClientRect();
      return `${Math.round(box.x)},${Math.round(box.y)},${Math.round(box.width)},${Math.round(box.height)}`;
    };
    let previous = rect();
    for (let i = 0; i < 3; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const next = rect();
      if (next === previous) return;
      previous = next;
    }
  }).catch(() => undefined);
}

export async function captureElementImage({
  handle,
  page,
  absPath,
}: {
  handle: import("playwright").ElementHandle<Element>;
  page: import("playwright").Page;
  absPath: string;
}): Promise<{
  status: "success" | "failed";
  failureReason: string | null;
  selectedButtonText: string | null;
  rawDimensions: { width: number; height: number } | null;
  rawWidth: number | null;
  rawHeight: number | null;
  sourceBackground: string | null;
  backgroundDetection: "detected" | "fallback" | null;
  isInIframe: boolean | null;
  debugCapturePath: string | null;
}> {
  await handle.scrollIntoViewIfNeeded();
  await waitForStableRender(page, handle);
  await waitForStableLayout(handle);

  const isVisible = await handle.isVisible().catch(() => false);
  if (!isVisible) {
    return { status: "failed", failureReason: "selected-candidate-not-visible", selectedButtonText: null, rawDimensions: null, rawWidth: null, rawHeight: null, sourceBackground: null, backgroundDetection: null, isInIframe: null, debugCapturePath: null };
  }

  const box = await handle.boundingBox();
  const selectedButtonText = (await handle.innerText().catch(() => "")).trim() || null;
  if (!box || box.width <= 0 || box.height <= 0) {
    return { status: "failed", failureReason: "selected-candidate-missing-bounds", selectedButtonText, rawDimensions: null, rawWidth: null, rawHeight: null, sourceBackground: null, backgroundDetection: null, isInIframe: null, debugCapturePath: null };
  }

  const rawDimensions = { width: Math.round(box.width), height: Math.round(box.height) };
  const { sourceBackground, backgroundDetection } = await detectSourceBackground(handle);
  const ownerFrame = await handle.ownerFrame().catch(() => null);
  const isInIframe = ownerFrame !== null && ownerFrame !== page.mainFrame();

  let buffer = await handle.screenshot({ type: "png" });
  let stats = await sharp(buffer).stats();
  let isBlank = stats.channels.every((c) => c.stdev < 3);
  if (isBlank) {
    // A blank first capture with valid bounds/visibility usually means the
    // owning frame (often a Storybook iframe) hadn't finished painting yet,
    // even though the DOM node and its layout already existed. One extra
    // wait-and-retry is cheap and resolves most of these.
    await waitForStableRender(page, handle);
    await new Promise((resolve) => setTimeout(resolve, 500));
    buffer = await handle.screenshot({ type: "png" });
    stats = await sharp(buffer).stats();
    isBlank = stats.channels.every((c) => c.stdev < 3);
  }
  if (isBlank) {
    // Don't just discard the evidence - save the actual blank buffer so it
    // can be inspected directly, and record whether this element was even
    // in an iframe. This distinguishes two very different root causes that
    // otherwise look identical from the outside: (a) a genuinely blank/
    // not-yet-painted capture (isInIframe: true, and the saved PNG will
    // literally be a flat color), vs (b) a real button whose own contrast
    // is just low enough to trip the stdev<3 heuristic as a false positive
    // (isInIframe may be false, and the saved PNG will show real content).
    const debugDir = path.join(process.cwd(), "scripts", "output", "blank-captures");
    const debugPath = path.join(debugDir, `${path.basename(absPath, path.extname(absPath))}.png`);
    const fs = await import("node:fs/promises");
    await fs.mkdir(debugDir, { recursive: true }).then(() => fs.writeFile(debugPath, buffer)).catch(() => undefined);
    return {
      status: "failed",
      failureReason: "blank-or-near-uniform-capture",
      selectedButtonText,
      rawDimensions,
      rawWidth: rawDimensions.width,
      rawHeight: rawDimensions.height,
      sourceBackground,
      backgroundDetection,
      isInIframe,
      debugCapturePath: debugPath,
    };
  }

  // Trim away any leftover card/container whitespace around the actual button
  // pixels (e.g. a slightly-too-generous bounding box, or built-in padding on
  // the matched element itself), using the detected page background as the
  // trim reference so we don't trim into the button's own background if it
  // happens to share a similar tone.
  let trimmedBuffer = buffer;
  try {
    trimmedBuffer = await sharp(buffer).trim({ background: sharpBackground(sourceBackground), threshold: 12 }).toBuffer();
  } catch {
    trimmedBuffer = buffer; // whole capture was near-uniform in a way trim() couldn't handle - fall back untouched
  }

  const trimmedMeta = await sharp(trimmedBuffer).metadata();
  if (!trimmedMeta.width || !trimmedMeta.height) {
    return { status: "failed", failureReason: "capture-missing-image-metadata", selectedButtonText, rawDimensions, rawWidth: rawDimensions.width, rawHeight: rawDimensions.height, sourceBackground, backgroundDetection, isInIframe, debugCapturePath: null };
  }

  // Scale to fit within the fixed content area: shrink oversized captures
  // (never distort), and modestly enlarge undersized ones (icon-only buttons)
  // up to a capped multiple so they don't look lost without going blurry.
  const fitScale = Math.min(MAX_CONTENT_WIDTH / trimmedMeta.width, MAX_CONTENT_HEIGHT / trimmedMeta.height);
  const scale = Math.min(MAX_UPSCALE, fitScale);

  let sizedBuffer = trimmedBuffer;
  let sizedWidth = trimmedMeta.width;
  let sizedHeight = trimmedMeta.height;
  if (Math.abs(scale - 1) > 0.02) {
    sizedWidth = Math.max(1, Math.round(trimmedMeta.width * scale));
    sizedHeight = Math.max(1, Math.round(trimmedMeta.height * scale));
    sizedBuffer = await sharp(trimmedBuffer)
      .resize({ width: sizedWidth, height: sizedHeight, kernel: sharp.kernel.lanczos3 })
      .toBuffer();
  }

  await sharp({
    create: {
      width: COVER_WIDTH,
      height: COVER_HEIGHT,
      channels: 4,
      background: sharpBackground(sourceBackground),
    },
  })
    .composite([{
      input: sizedBuffer,
      left: Math.round((COVER_WIDTH - sizedWidth) / 2),
      top: Math.round((COVER_HEIGHT - sizedHeight) / 2),
    }])
    .webp({ quality: 90 })
    .toFile(path.normalize(absPath));

  return { status: "success", failureReason: null, selectedButtonText, rawDimensions, rawWidth: rawDimensions.width, rawHeight: rawDimensions.height, sourceBackground, backgroundDetection, isInIframe, debugCapturePath: null };
}
