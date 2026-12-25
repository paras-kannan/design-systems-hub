"use client";

import Link from "next/link";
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
          <Link href="/components">Components</Link>
          <Link href="/about">About</Link>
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
