import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { ComponentsGrid } from "@/components/ComponentsGrid";
import { getComponentsCatalog } from "@/lib/components-catalog";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Components · Design Codex",
  description: "Browse common UI components and see how they're designed across leading design systems.",
};

export default function ComponentsPage() {
  return (
    <>
      <SiteHeader />
      <main className={styles.main}>
        <header className={styles.intro}>
          <p className={styles.eyebrow}>Components</p>
          <h1>Explore components across design systems.</h1>
          <p className={styles.lede}>
            Browse common UI components and discover how they&apos;re designed across leading design systems.
          </p>
        </header>
        <ComponentsGrid components={getComponentsCatalog()} />
      </main>
    </>
  );
}
