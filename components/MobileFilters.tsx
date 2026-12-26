"use client";

import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useId, useRef } from "react";
import { Button } from "./Button";
import styles from "./MobileFilters.module.css";

export type MobileFilterGroup = {
  label: string;
  options: readonly { value: string; label: string; count?: number }[];
  selected: string[];
  onChange: (selected: string[]) => void;
};

type SortProps<T extends string> = {
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
};

/** Phone-sized filter controls: one Filters button opening a bottom sheet, plus a native sort picker. */
export function MobileFilters<T extends string>({ groups, resultCount, onClear, sort }: {
  groups: MobileFilterGroup[];
  resultCount: number;
  onClear: () => void;
  sort?: SortProps<T>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const active = groups.reduce((sum, group) => sum + group.selected.length, 0);
  const close = () => dialogRef.current?.close();

  return (
    <div className={styles.bar}>
      <button type="button" className={styles.control} onClick={() => dialogRef.current?.showModal()}>
        <SlidersHorizontal size={16} aria-hidden="true" />
        Filters
        {active > 0 && <span className={styles.count}>{active}</span>}
      </button>

      {sort && (
        <label className={`${styles.control} ${styles.sort}`}>
          <span className={styles.srOnly}>Sort</span>
          <select value={sort.value} onChange={(event) => sort.onChange(event.target.value as T)}>
            {sort.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </label>
      )}

      <dialog
        ref={dialogRef}
        className={styles.sheet}
        aria-labelledby={titleId}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      >
        <header className={styles.header}>
          <h2 id={titleId}>Filters</h2>
          <button type="button" className={styles.close} aria-label="Close filters" onClick={close}><X size={18} /></button>
        </header>
        <div className={styles.body}>
          {groups.map((group) => (
            <fieldset key={group.label} className={styles.group}>
              <legend>{group.label}</legend>
              <div className={styles.chips}>
                {group.options.map((option) => {
                  const checked = group.selected.includes(option.value);
                  return (
                    <label key={option.value} className={styles.chip}>
                      <input
                        className={styles.srOnly}
                        type="checkbox"
                        checked={checked}
                        disabled={option.count === 0}
                        onChange={() => group.onChange(checked
                          ? group.selected.filter((item) => item !== option.value)
                          : [...group.selected, option.value])}
                      />
                      {option.label}
                      {option.count !== undefined && <small>{option.count}</small>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
        <footer className={styles.footer}>
          <Button hierarchy="tertiaryGray" onClick={onClear} disabled={active === 0}>Clear all</Button>
          <Button onClick={close}>Show {resultCount} {resultCount === 1 ? "result" : "results"}</Button>
        </footer>
      </dialog>
    </div>
  );
}
