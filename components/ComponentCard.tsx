import Link from "next/link";
import type { CatalogComponent } from "@/lib/components-catalog";
import { ComponentSpecimen } from "./ComponentSpecimen";
import styles from "./ComponentCard.module.css";

export function ComponentCard({ component }: { component: CatalogComponent }) {
  const { name, slug, specimenType, description, systemCount } = component;
  const systemCountLabel = `${systemCount} design ${systemCount === 1 ? "system" : "systems"}`;

  return (
    <article className={styles.card}>
      <Link href={`/components/${slug}`} className={styles.link} aria-label={`Explore ${name}`}>
        <div className={styles.specimen}>
          <ComponentSpecimen type={specimenType} />
        </div>
        <div className={styles.body}>
          <h3 className={styles.name}>{name}</h3>
          <p className={styles.systemCount}>{systemCountLabel}</p>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </Link>
    </article>
  );
}
