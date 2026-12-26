import type { Metadata } from "next";
import { CatalogView } from "@/components/CatalogView";
import { SiteHeader } from "@/components/SiteHeader";
import { getCatalog } from "@/lib/catalog";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Design systems",
  description: "Browse and filter 155+ public design systems by resources, frameworks, Figma kits, tokens, guidance and maintenance health to find the right reference.",
};

export default async function DesignSystemsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const q = (await searchParams).q;
  const query = typeof q === "string" ? q : "";

  return (
    <>
      <SiteHeader />
      <main className={`paper ${styles.main}`}>
        <header className={styles.intro}>
          <h1>Design systems</h1>
          <p>Explore design systems from products and organizations around the world.</p>
        </header>
        <CatalogView key={query} systems={getCatalog()} initialQuery={query} />
      </main>
    </>
  );
}
