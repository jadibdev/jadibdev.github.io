"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import styles from "./products.module.css";

interface ClaimData {
  text: string;
  receipts: { label: string; path: string | null; href: string | null }[];
}

/** Claims with footnote marks; each mark opens its receipts in place. */
export function ClaimList({ claims }: { claims: ClaimData[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <ol className={styles.claims}>
      {claims.map((c, i) => {
        const isOpen = open === i;
        const id = `r-${i}-${c.text.length}`;
        return (
          <li key={c.text} className={styles.claim}>
            <p className={styles.claimText}>
              {c.text}
              <button
                type="button"
                className={`mono ${styles.mark} ${isOpen ? styles.markOpen : ""}`}
                aria-expanded={isOpen}
                aria-controls={id}
                aria-label={`${isOpen ? "Hide" : "Show"} receipts for this claim`}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                {i + 1}
              </button>
            </p>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.ul
                  id={id}
                  className={styles.receipts}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  {c.receipts.map((r) => (
                    <li key={r.label + (r.path ?? r.href)}>
                      {r.href ? (
                        <a href={r.href} className={styles.receiptLink}>
                          <span>{r.label}</span>
                          <span className={`mono ${styles.receiptPath}`}>
                            {r.path ?? new URL(r.href).host} <span aria-hidden>↗</span>
                          </span>
                        </a>
                      ) : (
                        <span className={styles.receiptLink}>
                          <span>{r.label}</span>
                          <span className={`mono ${styles.receiptPath}`}>{r.path} · repo private for now</span>
                        </span>
                      )}
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ol>
  );
}
