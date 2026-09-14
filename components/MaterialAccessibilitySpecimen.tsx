"use client";

import { useId, useState } from "react";
import { Moon, Sun } from "lucide-react";
import styles from "./InsideDesignSystemSection.module.css";

export function MaterialAccessibilitySpecimen() {
  const id = useId();
  const [dark, setDark] = useState(false);
  const [size, setSize] = useState(16);

  return (
    <div className={styles.materialSpecimen} data-theme={dark ? "dark" : "light"}>
      <h4>Reading preferences</h4>
      <div className={styles.readingSample} style={{ fontSize: size }}>
        <strong>A clearer view</strong>
        <p>A little more room to read.</p>
      </div>
      <div className={styles.textSizeLabel}><label htmlFor={id}>Text size</label><output htmlFor={id}>{size}px</output></div>
      <div className={styles.textSizeControl}><span aria-hidden="true">A</span><input id={id} type="range" min={16} max={22} step={2} value={size} aria-valuetext={size + " pixels"} onChange={event => setSize(Number(event.target.value))} /><span aria-hidden="true">A</span></div>
      <label className={styles.themeControl}>
        {dark ? <Moon size={20} aria-hidden="true" /> : <Sun size={20} aria-hidden="true" />}
        <span>Dark theme</span>
        <span className={styles.materialSwitch}><input type="checkbox" role="switch" checked={dark} onChange={event => setDark(event.target.checked)} /><span aria-hidden="true" /></span>
      </label>
    </div>
  );
}
