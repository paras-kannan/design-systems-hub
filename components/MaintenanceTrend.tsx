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

export function MaintenanceTrend({ commits: rawCommits }: { commits: CommitWeek[] | null }) {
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

  // Trailing 12-month window, oldest to newest, ending at the current month.
  const monthLabels: { label: string; column: number }[] = [];
  let lastMonth = "";

  commits.forEach((week, index) => {
    const month = MONTH_FORMAT.format(new Date(`${week.week}T00:00:00Z`));

    if (month !== lastMonth) {
      lastMonth = month;
      monthLabels.push({ label: month, column: index + 1 });
    }
  });

  const columnTemplate = `repeat(${commits.length}, var(--trend-cell))`;

  return (
    <div className={styles.wrap}>
      <p className={styles.caption}>Commit activity, last 12 months</p>
      <div className={styles.calendar}>
        <div className={styles.months} style={{ gridTemplateColumns: columnTemplate }}>
          {monthLabels.map((entry) => (
            <span key={entry.label + entry.column} className={styles.monthLabel} style={{ gridColumnStart: entry.column }}>
              {entry.label}
            </span>
          ))}
        </div>
        <div className={styles.grid} style={{ gridTemplateColumns: columnTemplate }}>
          {commits.map((week) => {
            const start = new Date(`${week.week}T00:00:00Z`);
            return (
              <div key={week.week} className={styles.weekColumn}>
                {Array.from({ length: DAYS_PER_WEEK }, (_, day) => {
                  const commits = week.days[day] ?? 0;
                  const date = new Date(start.getTime() + day * DAY_MS);
                  const label = `Week of ${DATE_FORMAT.format(date)}: ${commits} commits`;
                  return (
                    <div
                      key={day}
                      className={styles.cell}
                      data-level={levelFor(commits, max)}
                      tabIndex={0}
                      aria-label={label}
                    >
                      <span className={styles.tooltip}>{label}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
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
