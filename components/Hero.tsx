"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { DesignSystem } from "@/lib/types";
import { SiteHeader } from "./SiteHeader";
import styles from "./Hero.module.css";

type HeroSystem = Pick<
  DesignSystem,
  "id" | "name" | "company" | "logo_path"
>;

const systemPresentation: Record<string, { logo: string; accent: string; column: string; row: string; scale: number }> = {
  carbon: { logo: "/carbon-logo.png", accent: "#0f62fe", column: "16", row: "2", scale: 1.12 },
  "github-primer": { logo: "/system-logos/github.svg?v=3", accent: "#0969da", column: "1", row: "1", scale: 0.92 },
  "aws-cloudscape-design-system": { logo: "/system-logos/aws.svg?v=3", accent: "#ff9900", column: "19", row: "1", scale: 1 },
  "adobe-spectrum": { logo: "/system-logos/adobe.svg?v=3", accent: "#fa0f00", column: "4", row: "1", scale: 0.88 },
  "fluent-ui": { logo: "/system-logos/microsoft.svg?v=3", accent: "#0078d4", column: "18", row: "3", scale: 0.9 },
  "atlassian-design-system": { logo: "/system-logos/atlassian.svg?v=3", accent: "#0052cc", column: "1", row: "4", scale: 0.88 },
  "shopify-polaris": { logo: "/system-logos/shopify.svg?v=3", accent: "#008060", column: "15", row: "5", scale: 0.94 },
  patternfly: { logo: "/system-logos/redhat.svg?v=3", accent: "#ee0000", column: "19", row: "6", scale: 0.9 },
  "google-material-design": { logo: "/system-logos/mui.svg?v=3", accent: "#1a73e8", column: "5", row: "6", scale: 0.92 },
  "alibaba-ant-design": { logo: "/system-logos/antdesign.svg?v=3", accent: "#1677ff", column: "3", row: "5", scale: 0.84 },
  "amplify-ui": { logo: "/system-logos/aws.svg?v=3", accent: "#ff9900", column: "1", row: "6", scale: 0.82 },
  "apple-developer-design-guidelines": { logo: "/system-logos/apple.svg", accent: "#1d1d1f", column: "15", row: "1", scale: 0.82 },
  "chakra-ui": { logo: "/system-logos/chakraui.svg?v=3", accent: "#319795", column: "18", row: "5", scale: 0.82 },
  "gov-uk-design-system": { logo: "/system-logos/govuk.svg?v=3", accent: "#005ea5", column: "3", row: "3", scale: 0.82 },
  radix: { logo: "/system-logos/radixui.svg", accent: "#111111", column: "19", row: "4", scale: 0.82 },
  "salesforce-lightning-design-system": { logo: "/system-logos/salesforce.svg?v=3", accent: "#0176d3", column: "16", row: "4", scale: 0.86 },
  "shadcn-ui": { logo: "/system-logos/shadcnui.svg", accent: "#111111", column: "5", row: "4", scale: 0.82 },
};

export function Hero({
  query,
  onQueryChange,
  systems,
}: {
  query?: string;
  onQueryChange?: (query: string) => void;
  systems: HeroSystem[];
}) {
  return (
    <>
      <SiteHeader query={query} onQueryChange={onQueryChange} />
      <header className={styles.wrapper}>
        <div className={styles.hero}>
          <div className={styles.ecosystem} aria-label="Featured design systems">
            <div className={styles.traces} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className={styles.systemIndex}>
              {systems.map((system) => {
                const presentation = systemPresentation[system.id];
                const href = `/design-systems/${system.id}`;
                const logo = presentation?.logo ?? system.logo_path ?? "/system-logos/github.svg";

                return (
                  <Link
                    key={system.id}
                    className={styles.systemLogo}
                    href={href}
                    style={{
                      "--accent": presentation?.accent ?? "#1868db",
                      "--column": presentation?.column ?? "auto",
                      "--row": presentation?.row ?? "auto",
                      "--scale": presentation?.scale ?? 1,
                    } as CSSProperties}
                  >
                    <Image src={logo} alt="" width={52} height={52} />
                    <span className={styles.systemMeta}>
                      <strong>{system.name}</strong>
                      <small>{system.company}</small>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
          <div className={styles.copy}>
            <p className={styles.eyebrow}>Design systems, decoded</p>
            <h1>Explore the systems behind great products.</h1>
            <p>Research 150+ design systems across foundations, components, patterns, guidance, and code.</p>
            <div className={styles.actions}>
              <Link className={styles.primaryAction} href="/design-systems">
                Browse systems
              </Link>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
