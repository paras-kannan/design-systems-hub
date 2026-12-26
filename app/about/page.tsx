import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/Button";
import { SiteHeader } from "@/components/SiteHeader";
import styles from "./page.module.css";

const FEEDBACK_URL = "https://tally.so/r/xVZLLy";
const PORTFOLIO_URL = "https://paraskannan.com";
const GITHUB_URL = "https://github.com/paras-kannan";

export const metadata: Metadata = {
  title: "About",
  description: "Why Design Codex exists, who made it, how the catalog of public design systems is researched, and how to share feedback or suggest a system.",
};

const external = { target: "_blank", rel: "noopener noreferrer" };
const arrow = <ArrowUpRight size={16} aria-hidden="true" />;

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className={`paper ${styles.main}`}>
        <header className={styles.hero}>
          <p className={styles.eyebrow}>About</p>
          <h1>About Design Codex</h1>
          <p className={styles.lead}>
            A practical reference for people who design and build with design systems.
          </p>
        </header>

        <section className={styles.section} aria-labelledby="why-title">
          <h2 id="why-title">Why it exists</h2>
          <p>
            Most design system directories are a wall of logos that link out. You still have to open
            every repo to learn whether a system is maintained, and every docs site to see how it
            handles a simple button.
          </p>
          <p>
            Design Codex does that legwork for you. It shows whether a system is alive, and how
            different systems build and name the same component, so you can compare them side by side.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="inside-title">
          <h2 id="inside-title">What&apos;s inside</h2>
          <ul className={styles.list}>
            <li>
              <strong>Design systems</strong>
              <span>Health signals pulled from GitHub and npm: recent commits, open issues, releases and downloads.</span>
            </li>
            <li>
              <strong>Components</strong>
              <span>Common components compared across systems, with real screenshots and the names each system uses.</span>
            </li>
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="maker-title">
          <h2 id="maker-title">Who made it</h2>
          <p>
            I&apos;m Parasuraman Kannan, a Staff UX Designer working on enterprise products and design
            systems. I like turning complex things into simple tools, and Design Codex is one of them.
            I also make Figma plugins and design system templates.
          </p>
          <div className={styles.actions}>
            <ButtonLink href={PORTFOLIO_URL} {...external} hierarchy="secondaryGray" trailingIcon={arrow}>
              Portfolio
            </ButtonLink>
            <ButtonLink href={GITHUB_URL} {...external} hierarchy="secondaryGray" trailingIcon={arrow}>
              GitHub
            </ButtonLink>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="feedback-title">
          <h2 id="feedback-title">Feedback</h2>
          <p>What do you think of Design Codex? I&apos;d love your honest take. It takes 30 seconds.</p>
          <div className={styles.actions}>
            <ButtonLink href={FEEDBACK_URL} {...external} trailingIcon={arrow}>
              Share your thoughts
            </ButtonLink>
          </div>
        </section>
      </main>
    </>
  );
}
