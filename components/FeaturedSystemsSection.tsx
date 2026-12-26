"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { ResourceIcon, type Resource } from "./ResourceIcon";
import type { DesignSystem } from "@/lib/types";
import styles from "./FeaturedSystemsSection.module.css";

type FeaturedSystem = Pick<
  DesignSystem,
  "id" | "name" | "company" | "logo_path" | "frameworks" | "figma_url" | "tokens_url" | "token_format"
>;

type FeaturedSystemsSectionProps = {
  systems: FeaturedSystem[];
  totalCount: number;
};

const logoOverrides: Record<string, string> = {
  carbon: "/carbon-logo.png",
  "google-material-design": "/system-logos/materialdesign.svg",
  patternfly: "/system-logos/redhat.svg",
  "gitlab-design-system-pajamas": "/system-logos/gitlab.svg",
};

const ICONS: Resource[] = ["React", "Figma", "Tokens"];

function resourceList(system: FeaturedSystem) {
  const resources: string[] = [];
  if (system.frameworks?.[0]) resources.push(system.frameworks[0]);
  if (system.figma_url) resources.push("Figma");
  if (system.tokens_url || system.token_format) resources.push("Tokens");
  return resources;
}

const DRIFT_SPEED = 30; // px per second while idle

function SystemCard({ system, hidden }: { system: FeaturedSystem; hidden?: boolean }) {
  const logo = logoOverrides[system.id] ?? system.logo_path;
  return (
    <li className={styles.item} aria-hidden={hidden || undefined}>
      <Link className={styles.card} href={`/design-systems/${system.id}`} tabIndex={hidden ? -1 : undefined}>
        <span className={styles.cardTop}>
          {logo ? (
            <Image className={styles.logo} src={logo} alt="" width={40} height={40} />
          ) : (
            <span className={`${styles.logo} ${styles.logoFallback}`} aria-hidden="true" />
          )}
          <ArrowUpRight className={styles.cardArrow} aria-hidden="true" size={18} strokeWidth={1.8} />
        </span>
        <span className={styles.identity}>
          <span className={styles.name}>{system.name}</span>
          <span className={styles.company}>{system.company}</span>
        </span>
        <span className={styles.resources}>
          {resourceList(system).map((resource) => (
            <span className={styles.resource} key={resource}>
              {ICONS.includes(resource as Resource) && <ResourceIcon resource={resource as Resource} size={13} />}
              {resource}
            </span>
          ))}
        </span>
      </Link>
    </li>
  );
}

export function FeaturedSystemsSection({ systems, totalCount }: FeaturedSystemsSectionProps) {
  const trackRef = useRef<HTMLUListElement>(null);

  // Experiment: endless slow drift. Hovering eases the drift to a stop and hands control to the
  // visitor: horizontal trackpad swipe or shift + wheel moves the strip. Touch can drag it.
  // Keyboard focus stops it. Two copies of the cards make the wrap-around seamless.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let offset = 0;
    let speed = still ? 0 : DRIFT_SPEED;
    let target = speed;
    let last = performance.now();
    let frame = 0;
    let touchX: number | null = null;

    // Exact period: distance from the first card to its first copy.
    const loopWidth = () => {
      const items = track.children;
      const half = items.length / 2;
      return (items[half] as HTMLElement).offsetLeft - (items[0] as HTMLElement).offsetLeft || 1;
    };
    const wrap = () => {
      const width = loopWidth();
      offset = ((offset % width) + width) % width;
      track.style.transform = `translateX(${-offset}px)`;
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      speed += (target - speed) * Math.min(dt * 6, 1);
      offset += speed * dt;
      wrap();
      frame = requestAnimationFrame(tick);
    };

    const idleTarget = () => (still || track.matches(":focus-within") ? 0 : DRIFT_SPEED);
    const enter = () => { target = 0; };
    const leave = () => { target = idleTarget(); };
    const wheel = (event: WheelEvent) => {
      const dx = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (!dx) return; // plain vertical wheel keeps scrolling the page
      event.preventDefault();
      offset += dx;
      wrap();
    };
    const touchStart = (event: TouchEvent) => { touchX = event.touches[0].clientX; target = 0; };
    const touchMove = (event: TouchEvent) => {
      if (touchX === null) return;
      const x = event.touches[0].clientX;
      offset += touchX - x;
      touchX = x;
      wrap();
    };
    const touchEnd = () => { touchX = null; target = idleTarget(); };
    const focusIn = () => { target = 0; };
    const focusOut = () => requestAnimationFrame(() => { target = track.matches(":hover") ? 0 : idleTarget(); });

    track.addEventListener("pointerenter", enter);
    track.addEventListener("pointerleave", leave);
    track.addEventListener("wheel", wheel, { passive: false });
    track.addEventListener("touchstart", touchStart, { passive: true });
    track.addEventListener("touchmove", touchMove, { passive: true });
    track.addEventListener("touchend", touchEnd);
    track.addEventListener("focusin", focusIn);
    track.addEventListener("focusout", focusOut);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("pointerenter", enter);
      track.removeEventListener("pointerleave", leave);
      track.removeEventListener("wheel", wheel);
      track.removeEventListener("touchstart", touchStart);
      track.removeEventListener("touchmove", touchMove);
      track.removeEventListener("touchend", touchEnd);
      track.removeEventListener("focusin", focusIn);
      track.removeEventListener("focusout", focusOut);
    };
  }, []);

  return (
    <section className={styles.featured} aria-labelledby="featured-systems-title">
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Featured systems</p>
          <p className={styles.subtext} id="featured-systems-title">
            Start with some of the most complete and influential systems in the Codex.
          </p>
        </div>
        <Link className={styles.viewAll} href="/design-systems">
          View all {totalCount}+ systems
          <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.8} />
        </Link>
      </div>

      <div className={styles.marquee}>
        {/* Two copies make the loop seamless; the second is hidden from assistive tech and tab order. */}
        <ul ref={trackRef} className={styles.track}>
          {systems.map((system) => <SystemCard key={system.id} system={system} />)}
          {systems.map((system) => <SystemCard key={`${system.id}-copy`} system={system} hidden />)}
        </ul>
      </div>
    </section>
  );
}
