"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./site.module.css";

const NAV = [
  { href: "/products/", label: "Products" },
  { href: "/open-source/", label: "Open source" },
  { href: "/about/", label: "About" },
  { href: "/resume/", label: "Résumé" },
];

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className={styles.header} data-site-chrome>
      <div className={`wrap ${styles.headerInner}`}>
        <Link href="/" className={`serif ${styles.mark}`}>
          Mohamed Jadib
        </Link>
        <nav aria-label="Main" className={styles.nav}>
          {NAV.map((n) => {
            const active = path?.startsWith(n.href.replace(/\/$/, ""));
            return (
              <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={styles.navLink}>
                {n.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
