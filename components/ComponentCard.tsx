import Link from "next/link";
import type { CatalogComponent } from "@/lib/components-catalog";
import { ComponentSpecimen } from "./ComponentSpecimen";
import styles from "./ComponentCard.module.css";

export function ComponentCard({ component }: { component: CatalogComponent }) {
  const { name, slug, specimenType, description, systemCount, aliases } = component;

  return (
    <article className={styles.card}>
      <Link href={`/components/${slug}`} className={styles.link} aria-label={`Explore ${name}`}>
        <div className={styles.specimen}>
          <ComponentSpecimen type={specimenType} />
        </div>
        <div className={styles.body}>
          <h3 className={styles.name}>{name}</h3>
          {description && <p className={styles.description}>{description}</p>}
          {aliases && aliases.length > 0 && (
            <p className={styles.aliases}>Also called {aliases.join(", ")}</p>
          )}
        </div>
        {systemCount !== undefined && (
          <div className={styles.footer}>Found in {systemCount} systems</div>
        )}
      </Link>
    </article>
  );
}
