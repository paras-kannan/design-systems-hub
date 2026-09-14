"use client";

import { useState } from "react";
import { Button, ButtonGroup, Checkbox, defaultTheme, Provider, Radio, RadioGroup, TextField } from "@adobe/react-spectrum";
import styles from "./InsideDesignSystemSection.module.css";

export function SpectrumComponentSpecimen() {
  const [name, setName] = useState("Website redesign");
  const [visibility, setVisibility] = useState("private");
  const [notifications, setNotifications] = useState(true);
  const [message, setMessage] = useState("");

  function reset() {
    setName("Website redesign");
    setVisibility("private");
    setNotifications(true);
    setMessage("");
  }

  return (
    <Provider theme={defaultTheme} colorScheme="light" scale="medium" UNSAFE_style={{ background: "transparent" }}>
      <form className={styles.spectrumForm} onSubmit={event => {
        event.preventDefault();
        setMessage(`"${name.trim()}" created as a ${visibility} project${notifications ? " with notifications on" : ""}.`);
      }}>
        <TextField label="Project name" value={name} onChange={value => { setName(value); setMessage(""); }} isRequired width="100%" />
        <RadioGroup label="Visibility" value={visibility} onChange={setVisibility} orientation="horizontal">
          <Radio value="private">Private</Radio>
          <Radio value="public">Public</Radio>
        </RadioGroup>
        <Checkbox isSelected={notifications} onChange={setNotifications}>Email notifications</Checkbox>
        <ButtonGroup>
          <Button variant="accent" type="submit" isDisabled={!name.trim()}>Create project</Button>
          <Button variant="secondary" onPress={reset}>Reset</Button>
        </ButtonGroup>
        <p className={styles.spectrumStatus} role="status">{message}</p>
      </form>
    </Provider>
  );
}
