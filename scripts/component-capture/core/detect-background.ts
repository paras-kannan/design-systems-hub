export const FALLBACK_PREVIEW_BACKGROUND = "#f1f2f4";

export async function detectSourceBackground(handle: import("playwright").ElementHandle<Element>): Promise<{ sourceBackground: string; backgroundDetection: "detected" | "fallback" }> {
  const sourceBackground = await handle.evaluate((el) => {
    try {
      const seen = new Set<Element>();
      let node: Element | null = el;

      // Follow the composed tree so slotted demos inherit their painted Shadow DOM background.
      while (node) {
        let parent: Element | null = node.assignedSlot ?? node.parentElement;
        if (!parent) {
          const root: Node = node.getRootNode();
          parent = root instanceof ShadowRoot ? root.host : null;
        }
        if (!parent || seen.has(parent)) break;
        seen.add(parent);
        node = parent;

        const value = getComputedStyle(node).backgroundColor;
        const match = value.match(/^rgba?\(([^)]+)\)$/);
        if (!match) continue;
        const parts = match[1].split(",").map((part) => Number.parseFloat(part.trim()));
        const [r, g, b, alpha = 1] = parts;
        if (![r, g, b, alpha].every(Number.isFinite) || alpha <= 0) continue;
        if (alpha < 1) return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;
        return `#${[r, g, b].map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0")).join("")}`;
      }
      return null;
    } catch {
      return null;
    }
  }).catch(() => null);

  return sourceBackground
    ? { sourceBackground, backgroundDetection: "detected" }
    : { sourceBackground: FALLBACK_PREVIEW_BACKGROUND, backgroundDetection: "fallback" };
}

export function sharpBackground(color: string): import("sharp").Color {
  const hex = color.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    return {
      r: Number.parseInt(hex[1].slice(0, 2), 16),
      g: Number.parseInt(hex[1].slice(2, 4), 16),
      b: Number.parseInt(hex[1].slice(4, 6), 16),
      alpha: 1,
    };
  }
  const rgba = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const [r, g, b, alpha = 1] = rgba[1].split(",").map((part) => Number.parseFloat(part.trim()));
    if ([r, g, b, alpha].every(Number.isFinite)) {
      return { r, g, b, alpha };
    }
  }
  return FALLBACK_PREVIEW_BACKGROUND;
}
