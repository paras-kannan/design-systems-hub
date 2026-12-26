"use client";

import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import type { CommitWeek } from "@/lib/types";
import styles from "./MaintenanceTrend.module.css";

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;

const MONTH_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short" });
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

function levelFor(commits: number, max: number) {
  if (commits === 0) return 0;
  const ratio = commits / max;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  return 1;
}

const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

export function MaintenanceTrend({ commits: rawCommits }: { commits: CommitWeek[] | null }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);

  // Open on the newest weeks, like GitHub's contribution graph.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  }, []);

  // One fixed-position tooltip for the whole chart, so the scroll box can't clip it.
  const showTip = (event: SyntheticEvent) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-tip]");
    if (!cell) return setTip(null);
    const rect = cell.getBoundingClientRect();
    const x = Math.min(Math.max(rect.left + rect.width / 2, 90), window.innerWidth - 90);
    setTip({ text: cell.dataset.tip ?? "", x, y: rect.top });
  };
  const hideTip = () => setTip(null);

  // The tooltip is position: fixed, so any scroll (page or chart) or resize would strand it.
  useEffect(() => {
    if (!tip) return;
    const hide = () => setTip(null);
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, { capture: true });
      window.removeEventListener("resize", hide);
    };
  }, [tip]);

  const commits = rawCommits?.filter((week) => typeof week.week === "string") ?? null;
  if (!commits || commits.length === 0) {
    return (
      <div className={styles.wrap}>
        <p className={styles.caption}>Commit activity, last 12 months</p>
        <p className={styles.unavailable}>Commit history unavailable.</p>
      </div>
    );
  }

  const max = Math.max(...commits.flatMap((week) => week.days ?? []), 1);
  const totalCommits = commits.reduce((sum, week) => sum + week.commits, 0);

  // Label the first week of each month. A partial leading month would collide with the next label.
  const labels = new Map<number, string>();
  let lastMonth = "";
  commits.forEach((week, index) => {
    const month = MONTH_FORMAT.format(new Date(`${week.week}T00:00:00Z`));
    if (month !== lastMonth) labels.set(index, (lastMonth = month));
  });
  const [first, second] = labels.keys();
  if (second !== undefined && second - first < 3) labels.delete(first);

  return (
    <div className={styles.wrap}>
      <p className={styles.caption}>
        Commit activity, last 12 months
      </p>
      <div className={styles.chart} style={{ "--weeks": commits.length } as React.CSSProperties}>
        <div className={styles.days} aria-hidden="true">
          <span className={styles.monthLabel} />
          {DAY_LABELS.map((day, index) => <span key={index}>{day}</span>)}
        </div>
        <div
          ref={scrollerRef}
          className={styles.scroller}
          onPointerOver={showTip}
          onPointerLeave={hideTip}
          onFocus={showTip}
          onBlur={hideTip}
        >
          <div className={styles.grid}>
            {commits.map((week, index) => {
              const start = new Date(`${week.week}T00:00:00Z`);
              return (
                <div key={week.week} className={styles.weekColumn}>
                  <span className={styles.monthLabel}>{labels.get(index)}</span>
                  {Array.from({ length: DAYS_PER_WEEK }, (_, day) => {
                    const commits = week.days[day] ?? 0;
                    const label = `${commits} ${commits === 1 ? "commit" : "commits"} on ${DATE_FORMAT.format(new Date(start.getTime() + day * DAY_MS))}`;
                    return <div key={day} className={styles.cell} data-level={levelFor(commits, max)} data-tip={label} tabIndex={0} aria-label={label} />;
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {/* Portal to body: the section's reveal animation transform would otherwise anchor position: fixed to it. */}
      {tip && createPortal(<span role="tooltip" className={styles.tooltip} style={{ left: tip.x, top: tip.y }}>{tip.text}</span>, document.body)}
      <div className={styles.footer}>
        <p className={styles.total}>{totalCommits} commits in the last year</p>
        <div className={styles.legend}>
          <span>less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} className={styles.legendCell} data-level={level} />
          ))}
          <span>more</span>
        </div>
      </div>
    </div>
  );
}
