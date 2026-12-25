import sharp from "sharp";

// Same 3:2 shape as the gallery card, so nothing is letterboxed there.
const WIDTH = 1400;
const HEIGHT = 933;
const PADDING = 0.12;
const THRESHOLD = 10;
const EDGE = 48;
const MAX_LINE = 9;
const MAX_EDGE_BAND = 36;
const CORNER = 60;
const CORNER_ARC = 600;

export type Cover = { webp: Buffer; background: string };

// Crops a demo box to the component inside it and centers that on a canvas in
// the demo's own background color. Returns null when the box holds nothing.
export async function normalizeCover(png: Buffer): Promise<Cover | null> {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  if (width < 24 || height < 12) return null;
  const pixel = (x: number, y: number) => (y * width + x) * channels;

  // Background is the most common color on a ring just inside the edge. The
  // edge itself is often a border, and a single corner can hit the component.
  const ring = Math.min(12, Math.floor(Math.min(width, height) / 4));
  const counts = new Map<number, number>();
  const count = (x: number, y: number) => {
    const i = pixel(x, y);
    const color = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    counts.set(color, (counts.get(color) ?? 0) + 1);
  };
  for (let x = ring; x < width - ring; x++) { count(x, ring); count(x, height - 1 - ring); }
  for (let y = ring; y < height - ring; y++) { count(ring, y); count(width - 1 - ring, y); }
  const color = [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0];
  const bg = [color >> 16, (color >> 8) & 255, color & 255];
  const marked = (x: number, y: number) => {
    const i = pixel(x, y);
    return Math.abs(data[i] - bg[0]) > THRESHOLD || Math.abs(data[i + 1] - bg[1]) > THRESHOLD || Math.abs(data[i + 2] - bg[2]) > THRESHOLD;
  };

  // A demo box often has its own thin border. Find such full length lines near
  // each side and step past them. A component touching the side is thicker.
  const past = (length: number, across: number, at: (depth: number, along: number) => boolean) => {
    let edge = 0;
    let run = 0;
    let start = 0;
    for (let depth = 0; depth < Math.min(EDGE, Math.floor(across / 4)); depth++) {
      let hits = 0;
      for (let along = 0; along < length; along++) if (at(depth, along)) hits++;
      if (hits / length > 0.85) {
        if (run === 0) start = depth;
        run++;
      }
      else {
        // A band flush with the side may be thicker: a strip of the wrapper.
        if (run > 0 && run <= (start <= 6 ? MAX_EDGE_BAND : MAX_LINE)) edge = depth;
        run = 0;
      }
    }
    return edge;
  };
  const left = past(height, width, (d, a) => marked(d, a));
  const right = width - 1 - past(height, width, (d, a) => marked(width - 1 - d, a));
  const top = past(width, height, (d, a) => marked(a, d));
  const bottom = height - 1 - past(width, height, (d, a) => marked(a, height - 1 - d));
  const framed = left > 0 || top > 0 || right < width - 1 || bottom < height - 1;

  // Rounded corners of a border or a clipping wrapper leave a small arc in the
  // corner of the box. A component that really sits there marks far more.
  const cornerOf = (x: number, y: number) => {
    const nearX = x - left < CORNER ? 0 : right - x < CORNER ? 1 : -1;
    const nearY = y - top < CORNER ? 0 : bottom - y < CORNER ? 1 : -1;
    return nearX < 0 || nearY < 0 ? -1 : nearX + nearY * 2;
  };
  const inCorner = [0, 0, 0, 0];
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      const corner = cornerOf(x, y);
      if (corner >= 0 && marked(x, y)) inCorner[corner]++;
    }
  }

  let [x0, y0, x1, y1, total] = [width, height, -1, -1, 0];
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (!marked(x, y)) continue;
      const corner = cornerOf(x, y);
      if (corner >= 0 && (framed || inCorner[corner] < CORNER_ARC)) continue;
      total++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (total < 120) return null;

  const content = await sharp(png)
    .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .resize({ width: Math.round(WIDTH * (1 - PADDING * 2)), height: Math.round(HEIGHT * (1 - PADDING * 2)), fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();
  const background = `#${bg.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
  const webp = await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background } })
    .composite([{ input: content }])
    .webp({ quality: 88 })
    .toBuffer();
  return { webp, background };
}
