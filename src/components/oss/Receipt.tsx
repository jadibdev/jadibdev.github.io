"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { KIND_LABEL, STATUS_LABEL, tone, type OssData, type OssItem } from "@/lib/oss";
import { StatusMark } from "./StatusMark";
import styles from "./oss.module.css";

const DAY = 86_400_000;
const d = (iso: string) => iso.slice(0, 10);
const days = (a: string, b: string) => {
  const n = Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / DAY));
  return n === 0 ? "same day" : `${n} day${n === 1 ? "" : "s"}`;
};

/** Deterministic decorative barcode from the item id. */
function bars(seed: string) {
  let h = 2166136261;
  const out: number[] = [];
  for (let i = 0; i < 46; i++) {
    h ^= seed.charCodeAt(i % seed.length) + i;
    h = Math.imul(h, 16777619) >>> 0;
    out.push(1 + (h % 3));
  }
  return out;
}

function barRects(seed: string) {
  const out: { x: number; w: number }[] = [];
  let x = 0;
  bars(seed).forEach((w, i) => {
    if (i % 2 === 0) out.push({ x, w });
    x += w + 1;
  });
  return out;
}

export function Receipt({ item, data, onClose }: { item: OssItem; data: OssData; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onClose]);

  const t = tone(item.status);
  const end = item.status === "landed" ? item.landedAt : item.closedAt;
  const rows: [string, React.ReactNode][] = [];

  rows.push([item.kind === "pr" ? "opened" : item.kind === "issue" ? "reported" : "joined", d(item.firstActivityAt)]);
  if (item.kind === "pr") {
    if (item.status === "landed" && item.landedAt) {
      rows.push(["landed", d(item.landedAt)]);
      rows.push(["time to land", days(item.createdAt, item.landedAt)]);
    } else if (item.status === "closed" && item.closedAt) {
      rows.push(["closed", d(item.closedAt)]);
    } else {
      rows.push(["in review", `${days(item.createdAt, data.generatedAt)} so far`]);
    }
    if (item.landedVia) {
      rows.push([
        "landed via",
        <span key="v">
          <a href={item.landedVia.url}>#{item.landedVia.number}</a>
          {item.landedVia.by && <> · re-created by {item.landedVia.by}</>}
          {item.landedVia.evidenceUrl && (
            <>
              {" "}
              · <a href={item.landedVia.evidenceUrl}>evidence</a>
            </>
          )}
        </span>,
      ]);
    }
    if (item.additions != null)
      rows.push([
        "diff",
        <span key="diff">
          <span className={styles.add}>+{item.additions}</span> <span className={styles.del}>−{item.deletions}</span> ·{" "}
          {item.changedFiles} file{item.changedFiles === 1 ? "" : "s"} · {item.commits} commit{item.commits === 1 ? "" : "s"}
        </span>,
      ]);
    if (item.reviewComments != null)
      rows.push(["review", `${item.reviewComments} inline comment${item.reviewComments === 1 ? "" : "s"} · ${item.comments ?? 0} in thread`]);
    if (item.reviewers?.length)
      rows.push(["reviewers", `${item.reviewers.join(", ")}${item.approved ? " · approved" : ""}`]);
  } else {
    if (end) rows.push([item.status === "resolved" ? "resolved" : "closed", d(end)]);
    if (item.myComments) rows.push(["my comments", String(item.myComments)]);
    else if (item.comments != null) rows.push(["comments", String(item.comments)]);
  }
  const stars = data.repos[item.repo]?.stars;
  if (stars) rows.push(["repo stars", stars.toLocaleString("en-US")]);

  return (
    <div className={styles.overlay}>
      <motion.div
        className={styles.backdrop}
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.aside
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        initial={reduce ? { opacity: 0 } : { x: "105%", rotate: 1.5 }}
        animate={reduce ? { opacity: 1 } : { x: 0, rotate: 0 }}
        exit={reduce ? { opacity: 0 } : { x: "105%", rotate: 1.5 }}
        transition={{ type: "spring", stiffness: 380, damping: 38 }}
      >
        <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="Close receipt">
          ×
        </button>
        <div className={`mono ${styles.receipt}`}>
          <div className={styles.rHead}>
            <span>RECEIPT</span>
            <span>{KIND_LABEL[item.kind].toUpperCase()}</span>
          </div>
          <div className={styles.rRef}>
            {item.repo}
            <span className={styles.rNum}>#{item.number}</span>
          </div>
          <h2 id="receipt-title" className={`serif ${styles.rTitle}`}>
            {item.title}
          </h2>
          <div className={`${styles.rStatus} ${styles[`t_${t}`]}`}>
            <StatusMark item={item} size={14} />
            {STATUS_LABEL[item.status].toUpperCase()}
            {item.draft && " · DRAFT"}
          </div>

          <hr className={styles.rRule} />
          <dl className={styles.rRows}>
            {rows.map(([k, v]) => (
              <div key={k} className={styles.rRow}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          {(item.summary || item.note || item.lesson) && <hr className={styles.rRule} />}
          {item.summary && (
            <p className={styles.rNote}>
              <span className={styles.rNoteK}>what it does</span>
              {item.summary}
            </p>
          )}
          {item.note && (
            <p className={styles.rNote}>
              <span className={styles.rNoteK}>note</span>
              {item.note}
            </p>
          )}
          {item.lesson && (
            <p className={`serif ${styles.rLesson}`}>
              <span className={`mono ${styles.rNoteK}`}>what the review taught me</span>
              {item.lesson}
            </p>
          )}

          <hr className={styles.rRule} />
          <div className={styles.rFoot}>
            <span>source: {data.source}</span>
            <span>verified {data.generatedAt.replace("T", " ").slice(0, 16)} UTC</span>
          </div>
          <svg className={styles.barcode} viewBox="0 0 184 28" preserveAspectRatio="none" aria-hidden>
            {barRects(`${item.repo}#${item.number}`).map((r) => (
              <rect key={r.x} x={r.x} y={0} width={r.w} height={28} />
            ))}
          </svg>
          <a className={styles.rCta} href={item.url}>
            View on GitHub <span aria-hidden>↗</span>
          </a>
        </div>
      </motion.aside>
    </div>
  );
}
