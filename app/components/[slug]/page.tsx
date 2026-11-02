import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { ComponentSpecimen } from "@/components/ComponentSpecimen";
import { SiteHeader } from "@/components/SiteHeader";
import { getComponentsCatalog } from "@/lib/components-catalog";
import { getImplementations, getNameDistribution } from "@/lib/component-relationships";
import { ComponentGallery } from "./ComponentGallery";
import styles from "./page.module.css";

export function generateStaticParams() {
  return getComponentsCatalog().map((component) => ({ slug: component.slug }));
}

export default async function ComponentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const component = getComponentsCatalog().find((item) => item.slug === slug);
  if (!component) notFound();

  const names = getNameDistribution(slug);
  const implementations = getImplementations(slug);
  const topCount = names[0]?.systems ?? 0;
  const systemCountLabel = `${component.systemCount} verified design ${component.systemCount === 1 ? "system" : "systems"}`;
  const implementationsHeading =
    implementations.length === 0
      ? "Implementations"
      : `${component.systemCount} design ${component.systemCount === 1 ? "system" : "systems"} · ${implementations.length} ${implementations.length === 1 ? "implementation" : "implementations"}`;

  return (
    <>
      <SiteHeader />
      <nav className={styles.backBar} aria-label="Back navigation">
        <div className={styles.backBarInner}>
          <ButtonLink href="/components" hierarchy="tertiaryGray" leadingIcon={<ArrowLeft aria-hidden="true" />}>
            Back to components
          </ButtonLink>
        </div>
      </nav>
      <main className={styles.main}>
        <header className={styles.hero}>
          <div className={styles.specimen}>
            <ComponentSpecimen type={component.specimenType} />
          </div>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{component.category}</p>
            <h1>{component.name}</h1>
            <p className={styles.description}>{component.description}</p>
            <p className={styles.count}>{systemCountLabel}</p>
          </div>
        </header>

        <section className={styles.section} aria-labelledby="names-title">
          <h2 id="names-title">How systems name this</h2>
          {names.length === 0 ? (
            <p className={styles.empty}>No verified name data found yet for this component.</p>
          ) : names.length === 1 ? (
            <p className={styles.singleName}>
              Every verified system calls this <strong>{names[0].name}</strong>.
            </p>
          ) : (
            <ul className={styles.nameList}>
              {names.map((entry) => (
                <li key={entry.name}>
                  <div className={styles.nameRow}>
                    <span className={styles.nameLabel}>{entry.name}</span>
                    <span className={styles.nameCount}>{entry.systems}</span>
                  </div>
                  <div className={styles.barTrack}>
                    <div className={styles.barFill} style={{ width: `${(entry.systems / topCount) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={styles.section} aria-labelledby="systems-title">
          <h2 id="systems-title">{implementationsHeading}</h2>
          {implementations.length === 0 ? (
            <p className={styles.empty}>No verified design systems found yet for this component.</p>
          ) : (
            <ComponentGallery implementations={implementations} />
          )}
        </section>
      </main>
    </>
  );
}
