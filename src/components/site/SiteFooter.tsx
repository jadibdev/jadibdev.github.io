import { buildInfo } from "@/lib/build-info";
import styles from "./site.module.css";

const fmt = (iso: string) => iso.replace("T", " ").slice(0, 16) + " UTC";

export function SiteFooter() {
  const sha = buildInfo.commit;
  return (
    <footer className={styles.footer} data-site-chrome>
      <div className={`wrap mono ${styles.footerInner}`}>
        <span>built {fmt(buildInfo.builtAt)}</span>
        {sha && (
          <span>
            from{" "}
            <a href={`${buildInfo.repoUrl}/commit/${sha}`} className={styles.footerLink}>
              {sha.slice(0, 7)}
            </a>
          </span>
        )}
        <span>GitHub data verified {fmt(buildInfo.dataVerifiedAt)}</span>
        <a href={buildInfo.repoUrl} className={styles.footerLink}>
          source
        </a>
      </div>
    </footer>
  );
}
