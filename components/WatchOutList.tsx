import { ArrowUpRight, Bug, CircleDot, MessageSquare, Sparkles } from "lucide-react";
import type { TopIssue } from "@/lib/types";
import styles from "./WatchOutList.module.css";

function iconFor(labels: string[]) {
  if (labels.some((label) => /bug/i.test(label))) return <Bug size={15} aria-hidden="true" className={styles.iconBug} />;
  if (labels.some((label) => /feature|enhancement/i.test(label))) return <Sparkles size={15} aria-hidden="true" className={styles.iconFeature} />;
  return <CircleDot size={15} aria-hidden="true" className={styles.iconDefault} />;
}

export function WatchOutList({ issues, repoUrl }: { issues: TopIssue[] | null; repoUrl: string }) {
  return (
    <div className={styles.wrap}>
      <p className={styles.caption}>Most-discussed open issues</p>
      {issues === null && <p className={styles.unavailable}>Issue data unavailable.</p>}
      {issues !== null && issues.length === 0 && (
        <p className={styles.unavailable}>No actively-discussed open issues right now.</p>
      )}
      {issues !== null && issues.length > 0 && (
        <ul className={styles.list}>
          {issues.map((issue) => (
            <li key={issue.number}>
              <a href={issue.html_url} target="_blank" rel="noopener noreferrer">
                {iconFor(issue.labels ?? [])}
                <span className={styles.title}>{issue.title}</span>
                <span className={styles.comments}><MessageSquare size={13} aria-hidden="true" />{issue.comments}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <a className={styles.viewAll} href={`${repoUrl}/issues`} target="_blank" rel="noopener noreferrer">
        View all open issues on GitHub
        <ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </div>
  );
}
