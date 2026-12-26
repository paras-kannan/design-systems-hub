"use client";

import { ArrowUpRight, Check, ChevronDown } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Implementation } from "@/lib/component-relationships";
import { Button } from "@/components/Button";
import { ComponentSpecimen } from "@/components/ComponentSpecimen";
import type { ComponentSpecimenType } from "@/lib/components-catalog";
import styles from "./ComponentGallery.module.css";
import filterStyles from "@/components/FilterBar.module.css";
import { MobileFilters } from "@/components/MobileFilters";

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

function PillFilter({ label, options, selected, onChange }: {
  label: string; options: string[]; selected: string[]; onChange: (values: string[]) => void;
}) {
  return (
    <details name="gallery-filter" className={filterStyles.filter}>
      <summary>
        {label}
        {selected.length > 0 && <span className={filterStyles.count}>{selected.length}</span>}
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      <fieldset className={filterStyles.menu}>
        <legend className={filterStyles.srOnly}>{label}</legend>
        {options.map((option) => {
          const checked = selected.includes(option);
          return (
            <label key={option} className={filterStyles.option}>
              <input
                className={filterStyles.srOnly}
                type="checkbox"
                name={label}
                value={option}
                checked={checked}
                onChange={() => onChange(checked ? selected.filter((item) => item !== option) : [...selected, option])}
              />
              <i className={filterStyles.checkbox}>{checked && <Check size={13} aria-hidden="true" />}</i>
              <span>{option}</span>
            </label>
          );
        })}
      </fieldset>
    </details>
  );
}

export function ComponentGallery({ implementations, specimenType }: { implementations: Implementation[]; specimenType: ComponentSpecimenType }) {
  const techOptions = useMemo(() => uniqueSorted(implementations.flatMap((item) => item.tech)), [implementations]);
  const featureOptions = useMemo(() => uniqueSorted(implementations.flatMap((item) => item.features)), [implementations]);

  const [activeTech, setActiveTech] = useState<string[]>([]);
  const [activeFeatures, setActiveFeatures] = useState<string[]>([]);
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  const [isControlsStuck, setIsControlsStuck] = useState(false);

  useEffect(() => {
    const sentinel = stickySentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => {
      setIsControlsStuck(!entry.isIntersecting && entry.boundingClientRect.top < 8);
    }, { rootMargin: "-8px 0px 0px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const filtered = implementations.filter(
    (item) =>
      (activeTech.length === 0 || activeTech.some((tech) => item.tech.includes(tech))) &&
      (activeFeatures.length === 0 || activeFeatures.some((feature) => item.features.includes(feature))),
  );

  const activeCount = activeTech.length + activeFeatures.length;

  return (
    <div>
      <div ref={stickySentinelRef} className={styles.stickySentinel} aria-hidden="true" />
      {(techOptions.length > 0 || featureOptions.length > 0) && (
        <div className={styles.controls} data-stuck={isControlsStuck}>
          {techOptions.length > 0 && <PillFilter label="Tech" options={techOptions} selected={activeTech} onChange={setActiveTech} />}
          {featureOptions.length > 0 && <PillFilter label="Resources" options={featureOptions} selected={activeFeatures} onChange={setActiveFeatures} />}
          {activeCount > 0 && (
            <Button className={filterStyles.desktopOnly} hierarchy="tertiaryGray" onClick={() => { setActiveTech([]); setActiveFeatures([]); }}>
              Clear filters
            </Button>
          )}
          <MobileFilters
            groups={[
              { label: "Tech", options: techOptions.map((value) => ({ value, label: value })), selected: activeTech, onChange: setActiveTech },
              { label: "Resources", options: featureOptions.map((value) => ({ value, label: value })), selected: activeFeatures, onChange: setActiveFeatures },
            ].filter((group) => group.options.length > 0)}
            resultCount={filtered.length}
            onClear={() => { setActiveTech([]); setActiveFeatures([]); }}
          />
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
                  <div className={styles.wireframe}>
                    <ComponentSpecimen type={specimenType} />
                    <span className={styles.wireframeLabel}>Wireframe · see docs</span>
                  </div>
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
