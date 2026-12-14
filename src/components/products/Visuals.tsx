"use client";

import { motion, useReducedMotion } from "motion/react";
import styles from "./products.module.css";

const ease = [0.22, 1, 0.36, 1] as const;

export function HonestfitVisual() {
  const reduce = useReducedMotion();
  return (
    <figure className={styles.shots}>
      <motion.img
        src="/products/honestfit/result.png"
        alt="Honestfit result: the tailored resume, match rate, and honesty check"
        width={1440}
        height={900}
        className={styles.shotMain}
        initial={reduce ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7, ease }}
      />
      <motion.img
        src="/products/honestfit/honesty-check.png"
        alt="The honesty check: claims the model added or assumed, to verify before sending"
        width={440}
        height={415}
        className={styles.shotInset}
        initial={reduce ? false : { opacity: 0, y: 24, rotate: 0 }}
        whileInView={{ opacity: 1, y: 0, rotate: -2 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7, delay: 0.25, ease }}
      />
      <figcaption className={`mono ${styles.caption}`}>
        From the public example page. The candidate and company are fictional.
      </figcaption>
    </figure>
  );
}

export function GworkerVisual() {
  const reduce = useReducedMotion();
  return (
    <figure className={styles.shots}>
      <motion.img
        src="/products/g-worker/dashboard.webp"
        alt="G-worker's activity feed: an email with hidden instructions to the AI, flagged, with a safe draft that ignores them"
        width={1440}
        height={900}
        className={styles.shotMain}
        initial={reduce ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7, ease }}
      />
      <motion.img
        src="/products/g-worker/judge.webp"
        alt="The pipeline trace: the judge rejects a draft for adding safety advice the business's files don't support"
        width={1124}
        height={962}
        className={styles.shotInset}
        initial={reduce ? false : { opacity: 0, y: 24, rotate: 0 }}
        whileInView={{ opacity: 1, y: 0, rotate: -2 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7, delay: 0.25, ease }}
      />
      <figcaption className={`mono ${styles.caption}`}>
        From the public demo, a recorded run with a real model. The company and senders are fictional.
      </figcaption>
    </figure>
  );
}

// An illustration of Dissent's ledger, built from the README's quick-start
// schema. Labeled as such on the page: it is not a recorded run.
const WITNESSES = ["gpt-4o-mini", "gemini-2.5-flash", "glm-4.7-flash"];
// `odd` marks the witnesses outside the majority group (after tolerance).
const FIELDS: { field: string; values: string[]; result: "agree" | "split"; note: string; severity?: string; odd?: number[] }[] = [
  { field: "changesPublicApi", values: ["true", "true", "false"], result: "split", note: "exact", severity: "critical", odd: [2] },
  { field: "risk", values: ["medium", "medium", "medium"], result: "agree", note: "exact" },
  { field: "affectedExports", values: ["{parse}", "{parse}", "{parse}"], result: "agree", note: "set" },
  { field: "confidence", values: ["0.80", "0.78", "0.55"], result: "split", note: "±0.05", severity: "info", odd: [2] },
  { field: "reasoning", values: ["…", "…", "…"], result: "agree", note: "free text, not compared" },
];

export function DissentVisual() {
  const reduce = useReducedMotion();
  const row = (i: number) => ({
    initial: reduce ? false : { opacity: 0, x: -8 },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true, margin: "-60px" },
    transition: { duration: 0.4, delay: 0.15 + i * 0.12, ease },
  });
  return (
    <figure className={styles.panel}>
      <div className={`mono ${styles.panelHead}`}>
        <span>ledger · ApiChangeReview</span>
        <span className={styles.panelTag}>illustration</span>
      </div>
      <div className={`mono ${styles.ledger}`} role="table" aria-label="Illustrative Dissent ledger">
        <div className={styles.ledgerRow} role="row">
          <span role="columnheader">field</span>
          {WITNESSES.map((w) => (
            <span key={w} role="columnheader" className={styles.ledgerWitness}>
              {w}
            </span>
          ))}
          <span role="columnheader">result</span>
        </div>
        {FIELDS.map((f, i) => (
          <motion.div key={f.field} className={styles.ledgerRow} role="row" {...row(i)}>
            <span role="cell" className={styles.ledgerField}>
              {f.field}
            </span>
            {f.values.map((v, j) => (
              <span
                key={j}
                role="cell"
                className={f.odd?.includes(j) ? styles.ledgerOdd : undefined}
              >
                {v}
              </span>
            ))}
            <span role="cell" className={f.result === "split" ? styles[`sev_${f.severity}`] : styles.ledgerAgree}>
              {f.result === "split" ? `split · ${f.severity}` : f.note === "free text, not compared" ? "not compared" : "agree"}
            </span>
          </motion.div>
        ))}
      </div>
      <motion.div className={`mono ${styles.ledgerFoot}`} {...row(FIELDS.length + 1)}>
        <span>
          advisory <b className={styles.sev_critical}>review-required</b>
        </span>
        <span>
          verdict <b>uncertain</b> · no artifact evidence
        </span>
      </motion.div>
      <figcaption className={`mono ${styles.caption}`}>
        Illustration of a ledger for the README&apos;s quick-start schema, not a recorded run.
      </figcaption>
    </figure>
  );
}

const LINES: { t: string; cls?: string }[] = [
  { t: "$ npx dissent-cli review --staged --check \"tsc --noEmit\"", cls: "cmd" },
  { t: "witnesses  3 answered · 0 failed" },
  { t: "check      tsc --noEmit  pass" },
  { t: "findings   1 critical split" },
  { t: "status     review-required", cls: "warn" },
  { t: "$ echo $?", cls: "cmd" },
  { t: "2", cls: "warn" },
];

export function CliVisual() {
  const reduce = useReducedMotion();
  return (
    <figure className={styles.panel}>
      <div className={`mono ${styles.panelHead}`}>
        <span>terminal</span>
        <span className={styles.panelTag}>illustration</span>
      </div>
      <pre className={`mono ${styles.term}`} aria-label="Illustrative dissent-cli session">
        {LINES.map((l, i) => (
          <motion.span
            key={i}
            className={`${styles.termLine} ${l.cls ? styles[`term_${l.cls}`] : ""}`}
            initial={reduce ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.25, delay: 0.2 + i * (l.cls === "cmd" ? 0.35 : 0.18) }}
          >
            {l.t}
            {"\n"}
          </motion.span>
        ))}
      </pre>
      <figcaption className={`mono ${styles.caption}`}>
        Illustration, output abbreviated. Exit code 2 means the review needs a human; a CI job fails on it.
      </figcaption>
    </figure>
  );
}
