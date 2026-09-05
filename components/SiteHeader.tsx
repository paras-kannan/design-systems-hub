"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SearchInput } from "./SearchInput";
import styles from "./SiteHeader.module.css";

export function SiteHeader({
  query,
  onQueryChange,
}: {
  query?: string;
  onQueryChange?: (query: string) => void;
}) {
  return (
    <header className={styles.wrapper}>
      <nav className={styles.nav} aria-label="Primary navigation">
        <Link href="/" className={styles.logo}><span aria-hidden="true"><em><i /><i /><i /><i /><i /><i /><i /><i /><i /></em></span>Design Codex</Link>
        <div className={styles.links}>
          <Link href="/design-systems">Design systems</Link>
          <Link href="/design-systems?q=component" onClick={() => onQueryChange?.("component")}>Components</Link>
          <Link href="/design-systems?q=pattern" onClick={() => onQueryChange?.("pattern")}>Patterns</Link>
          <Link href="/design-systems?q=foundation" onClick={() => onQueryChange?.("foundation")}>Foundations</Link>
          <a href="https://github.com/parasulike/design-systems-hub" target="_blank" rel="noopener noreferrer">About <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
        <form className={styles.search} action="/design-systems" role="search">
          <SearchInput
            name="q"
            aria-label="Search design systems"
            placeholder="Search design systems"
            value={onQueryChange ? query : undefined}
            onChange={(event) => onQueryChange?.(event.target.value)}
          />
        </form>
      </nav>
    </header>
  );
}
