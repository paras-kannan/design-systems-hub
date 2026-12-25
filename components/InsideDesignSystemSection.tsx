import { Accessibility, ArrowRight, Braces, Component, LayoutTemplate, Palette } from "lucide-react";
import { SpectrumComponentSpecimen } from "./SpectrumComponentSpecimen";
import { PrimerFormSpecimen } from "./PrimerFormSpecimen";
import { MaterialAccessibilitySpecimen } from "./MaterialAccessibilitySpecimen";
import styles from "./InsideDesignSystemSection.module.css";

export function InsideDesignSystemSection() {
  return (
    <section className={styles.section} aria-labelledby="inside-design-system-title">
      <div className={styles.header}>
        <h2 className={styles.eyebrow} id="inside-design-system-title">Inside design system</h2>
        <p className={styles.subtext}>See what design system work looks like: foundations, tokens, components, patterns, accessibility.</p>
      </div>
      <div className={styles.grid}>
        <article className={`${styles.card} ${styles.wide}`}>
          <header className={styles.cardCopy}><span className={styles.cardIcon}><Palette size={18} strokeWidth={1.8} aria-hidden="true" /></span><h3>Foundations</h3><p>How leading systems define visual language.</p><a className={styles.systemSource} href="https://atlassian.design/foundations">Atlassian Design System <ArrowRight size={13} aria-hidden="true" /></a></header>
          <div className={styles.foundations}>
            <div className={styles.typeSample}><span className={styles.label}>Typography / Heading</span><strong>Ag</strong><span className={styles.alphabet}>Made for teams.<br /><small>Clarity at every scale.</small></span></div>
            <div className={styles.foundationDetails}>
              <div><span className={styles.label}>Color / Bold backgrounds</span><div className={styles.swatches}><i /><i /><i /><i /><i /></div><div className={styles.paletteLabels}><span>Brand</span><span>Success</span><span>Warning</span><span>Danger</span><span>Neutral</span></div></div>
              <div className={styles.scales}>
                <div><span className={styles.label}>Spacing</span><div className={styles.spacing}>{[8, 16, 24, 32].map(size => <span key={size}><i style={{ height: size }} />{size}</span>)}</div></div>
                <div><span className={styles.label}>Radius</span><div className={styles.radii}>{[4, 8, 12].map(radius => <span key={radius}><i style={{ borderRadius: radius }} />{radius}</span>)}</div></div>
              </div>
            </div>
          </div>
        </article>
        <article className={`${styles.card} ${styles.wide}`}>
          <header className={styles.cardCopy}><span className={styles.cardIcon}><Braces size={18} strokeWidth={1.8} aria-hidden="true" /></span><h3>Design tokens</h3><p>How design decisions become reusable values.</p><a className={styles.systemSource} href="https://carbondesignsystem.com/elements/color/overview/#token-names">IBM Carbon <ArrowRight size={13} aria-hidden="true" /></a></header>
          <div className={styles.tokenSpecimen}>
            <dl className={styles.tokenChain}>
              {[
                ["#0f62fe", "Value"],
                ["Blue 60", "Palette"],
                ["$button-primary", "Semantic token"],
              ].map(([value, type]) => (
                <div key={type}>
                  <dt><i aria-hidden="true" /><code>{value}</code></dt>
                  <dd>{type}</dd>
                </div>
              ))}
            </dl>
            <div className={styles.tokenUsage} role="img" aria-label="Input token anatomy: background sets the surrounding surface; text-secondary colors the Email address label; field sets the input surface; text-placeholder colors the placeholder; border-strong sets the bottom border.">
              <span className={styles.tokenTag}>$background</span>
              <div className={styles.annotatedInput}>
                <div className={styles.labelAnnotation}><span className={styles.tokenTag}>$text-secondary</span><span className={styles.inputLabel}>Email address</span></div>
                <div className={styles.inputSurface}><span>you@example.com</span><span className={styles.tokenTag}>$field</span></div>
                <div className={styles.inputAnnotations}><span className={styles.tokenTag}>$text-placeholder</span><span className={styles.tokenTag}>$border-strong</span></div>
              </div>
            </div>
          </div>
        </article>
        <article className={styles.card}>
          <header className={styles.cardCopy}><span className={styles.cardIcon}><Component size={18} strokeWidth={1.8} aria-hidden="true" /></span><h3>Components</h3><p>See UI building blocks, anatomy, and states.</p><a className={styles.systemSource} href="https://react-spectrum.adobe.com/react-spectrum/">Adobe React Spectrum <ArrowRight size={13} aria-hidden="true" /></a></header>
          <SpectrumComponentSpecimen />
        </article>
        <article className={styles.card}>
          <header className={styles.cardCopy}><span className={styles.cardIcon}><LayoutTemplate size={18} strokeWidth={1.8} aria-hidden="true" /></span><h3>Patterns</h3><p>Common solutions to recurring user problems.</p><a className={styles.systemSource} href="https://primer.style/product/ui-patterns/forms/">GitHub Primer / Forms <ArrowRight size={13} aria-hidden="true" /></a></header>
          <PrimerFormSpecimen />
        </article>
        <article className={styles.card}>
          <header className={styles.cardCopy}><span className={styles.cardIcon}><Accessibility size={18} strokeWidth={1.8} aria-hidden="true" /></span><h3>Accessibility</h3><p>Inclusive experiences that work for everyone.</p><a className={styles.systemSource} href="https://m3.material.io/foundations/overview/principles">Material Design / Accessibility <ArrowRight size={13} aria-hidden="true" /></a></header>
          <MaterialAccessibilitySpecimen />
        </article>
      </div>
    </section>
  );
}
