"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./LogoMark.module.css";

// Draw-in plays once per full page load, not on every client navigation.
let played = false;

const DOTS = [-4.5, 0, 4.5].flatMap((y) => [-4.5, 0, 4.5].map((x) => [x, y]));

// Dice faces on the 3x3 grid. Index 3 (four corners) is the resting logo.
const FACES = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const REST = 3;

export function LogoMark({ size = 36, intro = false }: { size?: number; intro?: boolean }) {
  const [animate] = useState(() => intro && !played);
  const [face, setFace] = useState(REST);
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (intro) played = true;
  }, [intro]);

  // Roll like a die while the parent link is hovered or focused.
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const randomFace = (not: number) => {
      const next = Math.floor(Math.random() * (FACES.length - 1));
      return next >= not ? next + 1 : next;
    };
    const roll = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      clearInterval(timer);
      let ticks = 0;
      timer = setInterval(() => {
        setFace((current) => randomFace(current));
        if (++ticks >= 5) clearInterval(timer);
      }, 90);
    };
    const rest = () => {
      clearInterval(timer);
      setFace(REST);
    };
    host.addEventListener("pointerenter", roll);
    host.addEventListener("focus", roll);
    host.addEventListener("pointerleave", rest);
    host.addEventListener("blur", rest);
    return () => {
      clearInterval(timer);
      host.removeEventListener("pointerenter", roll);
      host.removeEventListener("focus", roll);
      host.removeEventListener("pointerleave", rest);
      host.removeEventListener("blur", rest);
    };
  }, []);

  return (
    <svg
      ref={ref}
      className={styles.mark}
      data-intro={animate || undefined}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <g transform="rotate(45 16 16)">
        <rect x="6.5" y="6.5" width="19" height="19" rx="5" pathLength={1} />
        {DOTS.map(([x, y], index) => (
          <circle
            key={index}
            cx={16 + x}
            cy={16 + y}
            r={1.7}
            data-on={FACES[face].includes(index) || undefined}
            style={{ "--i": index } as React.CSSProperties}
          />
        ))}
      </g>
    </svg>
  );
}
