import { CircleCheck, CircleHelp, Clock, TriangleAlert } from "lucide-react";
import type { HealthLabel } from "@/lib/types";
import styles from "./HealthFlag.module.css";

export const HEALTH_FLAG = {
  Active: { icon: CircleCheck, text: "Active", title: "Commits in the last 3 months." },
  Slowing: { icon: Clock, text: "Slowing", title: "No commits in the last 3+ months." },
  Stale: { icon: TriangleAlert, text: "Stale", title: "No commits in over a year." },
  Unknown: { icon: CircleHelp, text: "No data", title: "Commit history unavailable, maintenance status not verified." },
} as const;

export function HealthFlag({ health }: { health: HealthLabel }) {
  const flag = HEALTH_FLAG[health];
  return (
    <span className={styles.healthFlag} data-level={health} title={flag.title}>
      <flag.icon size={14} strokeWidth={2} aria-hidden="true" />
      {flag.text}
    </span>
  );
}
