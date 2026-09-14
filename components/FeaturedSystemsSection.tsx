import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Package } from "lucide-react";
import type { DesignSystem } from "@/lib/types";
import styles from "./FeaturedSystemsSection.module.css";

type FeaturedSystem = Pick<
  DesignSystem,
  "id" | "name" | "company" | "logo_path" | "frameworks" | "figma_url" | "tokens_url" | "token_format"
>;

type FeaturedSystemsSectionProps = {
  systems: FeaturedSystem[];
  totalCount: number;
};

const logoOverrides: Record<string, string> = {
  carbon: "/carbon-logo.png",
};

function resourceList(system: FeaturedSystem) {
  const resources: string[] = [];
  if (system.frameworks?.includes("React")) resources.push("React");
  if (system.figma_url) resources.push("Figma");
  if (system.tokens_url || system.token_format) resources.push("Tokens");
  return resources;
}

export function FeaturedSystemsSection({ systems, totalCount }: FeaturedSystemsSectionProps) {
  return (
    <section className={styles.featured} aria-labelledby="featured-systems-title">
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Featured systems</p>
          <p className={styles.subtext} id="featured-systems-title">
            Start with some of the most complete and influential systems in the Codex.
          </p>
        </div>
        <Link className={styles.viewAll} href="/design-systems">
          View all {totalCount}+ systems
          <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.8} />
        </Link>
      </div>

      <ol className={styles.list}>
        {systems.map((system, index) => (
          <li className={styles.row} key={system.id}>
            <Link className={styles.rowLink} href={`/design-systems/${system.id}`}>
              <span className={styles.index}>{String(index + 1).padStart(2, "0")}</span>
              {(() => {
                const logo = logoOverrides[system.id] ?? system.logo_path;
                return logo ? (
                  <Image className={styles.logo} src={logo} alt="" width={32} height={32} />
                ) : (
                  <span className={`${styles.logo} ${styles.logoFallback}`} aria-hidden="true" />
                );
              })()}
              <span className={styles.identity}>
                <span className={styles.name}>{system.name}</span>
                <span className={styles.company}>{system.company}</span>
              </span>
              <span className={styles.resources}>
                {resourceList(system).map((resource) => (
                  <span className={styles.resource} key={resource}>
                    <Package size={14} strokeWidth={1.6} aria-hidden="true" />
                    {resource}
                  </span>
                ))}
              </span>
              <ArrowUpRight className={styles.rowArrow} aria-hidden="true" size={18} strokeWidth={1.8} />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
