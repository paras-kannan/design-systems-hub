"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { CatalogComponent } from "@/lib/components-catalog";
import { ComponentCard } from "./ComponentCard";
import { SearchInput } from "./SearchInput";
import { Button } from "./Button";
import { MobileFilters } from "./MobileFilters";
import styles from "./ComponentsGrid.module.css";
import filterStyles from "./FilterBar.module.css";

type SortOption = "popular" | "name";

const SORT_OPTIONS: [SortOption, string][] = [
  ["popular", "Most common"],
  ["name", "Name A–Z"],
];

function SortMenu({ sort, onChange }: { sort: SortOption; onChange: (sort: SortOption) => void }) {
  const sortLabel = SORT_OPTIONS.find(([value]) => value === sort)?.[1];
  return (
    <details name="components-filter" className={`${filterStyles.filter} ${filterStyles.sort}`}>
      <summary>{sortLabel}<ChevronDown size={15} aria-hidden="true" /></summary>
      <fieldset className={filterStyles.menu}>
        <legend className={filterStyles.srOnly}>Sort components</legend>
        {SORT_OPTIONS.map(([value, label]) => (
          <label key={value} className={filterStyles.option}>
            <input className={filterStyles.srOnly} type="radio" name="components-sort" value={value} checked={sort === value} onChange={() => onChange(value)} />
            <span>{label}</span>{sort === value && <Check size={15} aria-hidden="true" />}
          </label>
        ))}
      </fieldset>
    </details>
  );
}

function CategoryFilter({ categories, selected, onChange }: {
  categories: [string, number][]; selected: string[]; onChange: (categories: string[]) => void;
}) {
  return (
    <details name="components-filter" className={filterStyles.filter}>
      <summary>
        Category
        {selected.length > 0 && <span className={filterStyles.count}>{selected.length}</span>}
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      <fieldset className={filterStyles.menu}>
        <legend className={filterStyles.srOnly}>Category</legend>
        {categories.map(([category, count]) => {
          const checked = selected.includes(category);
          return (
            <label key={category} className={filterStyles.option}>
              <input
                className={filterStyles.srOnly}
                type="checkbox"
                name="category"
                value={category}
                checked={checked}
                onChange={() => onChange(checked ? selected.filter((item) => item !== category) : [...selected, category])}
              />
              <i className={filterStyles.checkbox}>{checked && <Check size={13} aria-hidden="true" />}</i>
              <span>{category}</span><small>{count}</small>
            </label>
          );
        })}
      </fieldset>
    </details>
  );
}

export function ComponentsGrid({ components }: { components: CatalogComponent[] }) {
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [sort, setSort] = useState<SortOption>("popular");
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

  const categoryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const component of components) counts.set(component.category, (counts.get(component.category) ?? 0) + 1);
    return Array.from(counts.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [components]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = components.filter((component) => {
      const matchesQuery = !q || [component.name, ...(component.searchTerms ?? [])].some((label) => label.toLowerCase().includes(q));
      const matchesCategory = categories.length === 0 || categories.includes(component.category);
      return matchesQuery && matchesCategory;
    });
    return [...matches].sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : b.systemCount - a.systemCount);
  }, [components, query, categories, sort]);

  return (
    <section className={styles.section}>
      <div ref={stickySentinelRef} className={styles.stickySentinel} aria-hidden="true" />
      <div className={styles.controls} data-stuck={isControlsStuck}>
        <div className={styles.searchWrap}>
          <SearchInput
            aria-label="Search components"
            placeholder="Search components…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={() => setQuery("")}
          />
        </div>
        <CategoryFilter categories={categoryOptions} selected={categories} onChange={setCategories} />
        {categories.length > 0 && (
          <Button className={filterStyles.desktopOnly} hierarchy="tertiaryGray" onClick={() => setCategories([])}>
            Clear filters
          </Button>
        )}
        <SortMenu sort={sort} onChange={setSort} />
        <MobileFilters
          groups={[{
            label: "Category",
            options: categoryOptions.map(([value, count]) => ({ value, label: value, count })),
            selected: categories,
            onChange: setCategories,
          }]}
          resultCount={filtered.length}
          onClear={() => setCategories([])}
          sort={{ value: sort, options: SORT_OPTIONS, onChange: setSort }}
        />
      </div>
      {filtered.length === 0 ? (
        <p className={styles.empty}>No components match your search.</p>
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
