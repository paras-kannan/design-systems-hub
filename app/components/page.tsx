import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { ComponentsGrid } from "@/components/ComponentsGrid";
import { getComponentsCatalog } from "@/lib/components-catalog";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Components",
  description: "Browse common UI components like buttons, modals and tabs, and compare how they're named, designed and built across leading design systems.",
};

export default function ComponentsPage() {
  return (
    <>
      <SiteHeader />
      <main className={`paper ${styles.main}`}>
        <header className={styles.intro}>
          <h1>Components</h1>
          <p>Browse common UI components and discover how they&apos;re designed across leading design systems.</p>
        </header>
        <ComponentsGrid components={getComponentsCatalog()} />
      </main>
    </>
  );
}
