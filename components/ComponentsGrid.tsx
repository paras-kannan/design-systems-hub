"use client";

import { useMemo, useState } from "react";
import type { CatalogComponent } from "@/lib/components-catalog";
import { ComponentCard } from "./ComponentCard";
import { SearchInput } from "./SearchInput";
import styles from "./ComponentsGrid.module.css";

export function ComponentsGrid({ components }: { components: CatalogComponent[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return components;
    return components.filter((component) =>
      [component.name, ...(component.searchTerms ?? [])].some((label) => label.toLowerCase().includes(q)),
    );
  }, [components, query]);

  return (
    <section className={styles.section}>
      <div className={styles.searchWrap}>
        <SearchInput
          aria-label="Search components"
          placeholder="Search components…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onClear={() => setQuery("")}
        />
      </div>
      {filtered.length === 0 ? (
        <p className={styles.empty}>No components match “{query}”.</p>
      ) : (
        <div className={styles.grid}>
          {filtered.map((component) => (
            <ComponentCard key={component.slug} component={component} />
          ))}
        </div>
      )}
    </section>
  );
}
