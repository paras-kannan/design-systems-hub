import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { getComponentsCatalog } from "@/lib/components-catalog";

const BASE = "https://designcodex.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/design-systems", "/components", "/about"];
  return [
    ...pages.map((path) => ({ url: `${BASE}${path}` })),
    ...getCatalog().map((system) => ({ url: `${BASE}/design-systems/${system.id}` })),
    ...getComponentsCatalog().map((component) => ({ url: `${BASE}/components/${component.slug}` })),
  ];
}
