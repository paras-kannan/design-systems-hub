"use client";

import { useId, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import styles from "./InsideDesignSystemSection.module.css";

export function PrimerFormSpecimen() {
  const id = useId();
  const nameInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("design-system");
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <form className={styles.primerForm} noValidate onSubmit={event => {
      event.preventDefault();
      setSaved(false);
      if (!name.trim()) {
        setError(true);
        nameInput.current?.focus();
        return;
      }
      setError(false);
      setSaved(true);
    }}>
      <h4>Repository details</h4>
      <div className={styles.primerField}>
        <label htmlFor={id + "-name"}>Repository name <span aria-hidden="true">*</span></label>
        <input ref={nameInput} id={id + "-name"} value={name} required aria-invalid={error || undefined} aria-describedby={id + (error ? "-error" : "-hint")} onChange={event => {
          setName(event.target.value);
          setSaved(false);
          if (error && event.target.value.trim()) setError(false);
        }} />
        {error
          ? <p className={styles.primerError} id={id + "-error"}><CircleAlert size={14} aria-hidden="true" />Enter a repository name.</p>
          : <p id={id + "-hint"}>A short, memorable name for your repository.</p>}
      </div>
      <div className={styles.primerField}>
        <label htmlFor={id + "-description"}>Description <span className={styles.optional}>(optional)</span></label>
        <textarea id={id + "-description"} defaultValue="Shared components for our products." rows={2} onChange={() => setSaved(false)} />
      </div>
      <div className={styles.primerActions}><button type="submit">Save changes</button><span role="status">{saved ? "Changes saved in this preview." : ""}</span></div>
    </form>
  );
}
