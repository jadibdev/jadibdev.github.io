import { receiptHref, type Product } from "@/content/products";
import { ClaimList } from "./ClaimList";
import { HonestfitVisual, GworkerVisual, DissentVisual, CliVisual } from "./Visuals";
import styles from "./products.module.css";

export function CaseFile({ product: p, index }: { product: Product; index: number }) {
  const num = String(index).padStart(2, "0");
  const repoHref = p.repoPublic ? `https://github.com/${p.repo}` : null;

  // Resolve receipts on the server so the client list only gets plain data.
  const claims = p.claims.map((c) => ({
    text: c.text,
    receipts: c.receipts.map((r) => ({ label: r.label, path: r.path ?? null, href: receiptHref(p, r) })),
  }));

  return (
    <section id={p.slug} className={styles.case} aria-labelledby={`${p.slug}-title`}>
      <div className="wrap">
        <div className={`mono ${styles.caseBar}`}>
          <span>case file {num}</span>
          <span>{p.kind}</span>
          {p.version && <span>v{p.version}</span>}
          <span>{p.license}</span>
        </div>

        <div className={styles.caseHead}>
          <div className={styles.caseTitleBlock}>
            <h2 id={`${p.slug}-title`} className={`serif ${styles.caseTitle}`}>
              {p.name}
            </h2>
            <p className={`serif ${styles.tagline}`}>{p.tagline}</p>
            <div className={styles.links}>
              {p.links.map((l) => (
                <a key={l.href} href={l.href} className={styles.linkBtn}>
                  {l.label} <span aria-hidden>↗</span>
                </a>
              ))}
              {repoHref ? (
                <a href={repoHref} className={styles.linkBtnGhost} aria-label={`Source code: ${p.repo} on GitHub`}>
                  <span className="mono">Source code</span> <span aria-hidden>↗</span>
                </a>
              ) : (
                <span className={styles.linkPending}>
                  <span className="mono">Source code</span> · going public soon
                </span>
              )}
            </div>
          </div>
          <div className={styles.visual}>
            {p.visual === "honestfit" && <HonestfitVisual />}
            {p.visual === "gworker" && <GworkerVisual />}
            {p.visual === "dissent" && <DissentVisual />}
            {p.visual === "cli" && <CliVisual />}
          </div>
        </div>

        <div className={styles.grid}>
          <div className={styles.col}>
            <div className={styles.cell}>
              <h3 className={`mono ${styles.cellK}`}>The problem</h3>
              <p className={styles.problem}>{p.problem}</p>
            </div>
            <div className={styles.cell}>
              <h3 className={`mono ${styles.cellK}`}>How it checks itself</h3>
              <ul className={styles.bullets}>
                {p.checks.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <div className={`${styles.cell} ${styles.cellNotYet}`}>
              <h3 className={`mono ${styles.cellK}`}>What it doesn&apos;t do (yet)</h3>
              <ul className={styles.bullets}>
                {p.notYet.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className={`${styles.col} ${styles.colClaims}`}>
            <div className={styles.cell}>
              <h3 className={`mono ${styles.cellK}`}>What it claims · open a mark for the proof</h3>
              <ClaimList claims={claims} />
            </div>
          </div>
        </div>

        <p className={`mono ${styles.stack}`}>
          {p.stack.map((s, i) => (
            <span key={s}>
              {i > 0 && <span aria-hidden> · </span>}
              {s}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
