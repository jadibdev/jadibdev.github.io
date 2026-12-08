"use client";

import styles from "./resume.module.css";

export function PrintButton() {
  return (
    <button type="button" className={styles.printBtn} onClick={() => window.print()}>
      Print / save as PDF
    </button>
  );
}
