"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import type { Implementation } from "@/lib/component-relationships";
import styles from "./ComponentGallery.module.css";

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

export function ComponentGallery({ implementations }: { implementations: Implementation[] }) {
  const techOptions = useMemo(() => uniqueSorted(implementations.flatMap((item) => item.tech)), [implementations]);
  const featureOptions = useMemo(() => uniqueSorted(implementations.flatMap((item) => item.features)), [implementations]);

  const [activeTech, setActiveTech] = useState<string | null>(null);
  const [activeFeature, setActiveFeature] = useState<string | null>(null);

  const filtered = implementations.filter(
    (item) =>
      (!activeTech || item.tech.includes(activeTech)) &&
      (!activeFeature || item.features.includes(activeFeature)),
  );

  return (
    <div>
      {(techOptions.length > 0 || featureOptions.length > 0) && (
        <div className={styles.filters}>
          {techOptions.length > 0 && (
            <div className={styles.filterGroup}>
              <span className={styles.filterLabel}>Tech</span>
              {techOptions.map((tech) => (
                <button
                  key={tech}
                  type="button"
                  className={styles.pill}
                  data-active={activeTech === tech}
                  onClick={() => setActiveTech(activeTech === tech ? null : tech)}
                >
                  {tech}
                </button>
              ))}
            </div>
          )}
          {featureOptions.length > 0 && (
            <div className={styles.filterGroup}>
              <span className={styles.filterLabel}>Resources</span>
              {featureOptions.map((feature) => (
                <button
                  key={feature}
                  type="button"
                  className={styles.pill}
                  data-active={activeFeature === feature}
                  onClick={() => setActiveFeature(activeFeature === feature ? null : feature)}
                >
                  {feature}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className={styles.empty}>No implementations match these filters.</p>
      ) : (
        <ul className={styles.grid}>
          {filtered.map((item) => (
            <li key={`${item.systemId}-${item.matchedComponentName}`} className={styles.card}>
              <div
                className={styles.preview}
                style={item.previewBackground ? { backgroundColor: item.previewBackground } : undefined}
              >
                {item.screenshotPath ? (
                  <Image
                    src={`${item.screenshotPath}?bg=${encodeURIComponent(item.sourceBackground ?? "unknown")}`}
                    alt=""
                    fill
                    className={styles.previewImage}
                    unoptimized
                  />
                ) : (
                  <span className={styles.previewPlaceholder} aria-hidden="true" />
                )}
              </div>
              <div className={styles.body}>
                <a href={item.componentUrl} target="_blank" rel="noopener noreferrer" className={styles.nameRow}>
                  <span className={styles.name}>{item.matchedComponentName}</span>
                  <ArrowUpRight size={14} aria-hidden="true" className={styles.linkIcon} />
                </a>
                <p className={styles.systemName}>{item.systemName}</p>
                {(item.tech.length > 0 || item.features.length > 0) && (
                  <div className={styles.tags}>
                    {item.tech.length > 0 && <p className={styles.tagLine}>{item.tech.join(" · ")}</p>}
                    {item.features.length > 0 && <p className={styles.tagLine}>{item.features.join(" · ")}</p>}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
