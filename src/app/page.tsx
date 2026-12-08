import Link from "next/link";
import { oss } from "@/lib/oss";
import { products } from "@/content/products";
import { profile } from "@/content/profile";
import styles from "@/components/about/home.module.css";

export default function Home() {
  const prs = oss.items.filter((i) => i.kind === "pr");
  const landed = prs.filter((i) => i.status === "landed").length;
  const open = prs.filter((i) => i.status === "open").length;

  const doors = [
    {
      href: "/products/",
      label: "Products",
      figure: String(products.length),
      unit: "finished",
      line: products.map((p) => p.name).join(" · "),
    },
    {
      href: "/open-source/",
      label: "Open source",
      figure: String(landed),
      unit: `landed · ${open} in review`,
      line: `${Object.keys(oss.repos).length} repositories, closed PRs included`,
    },
    {
      href: "/about/",
      label: "About",
      figure: "2013",
      unit: "first line of C",
      line: "How I work, and what I'm looking for",
    },
  ];

  return (
    <div className={`wrap ${styles.home}`}>
      <p className={`mono ${styles.kicker}`}>{profile.role}</p>
      <h1 className={`serif ${styles.h1}`}>
        I don&apos;t claim a conventional background. <em>I invite people to look at the work.</em>
      </h1>
      <p className={styles.lede}>Every claim on this site links to its proof.</p>

      <ul className={styles.doors}>
        {doors.map((d) => (
          <li key={d.href}>
            <Link href={d.href} className={styles.door}>
              <span className={`mono ${styles.doorLabel}`}>{d.label} →</span>
              <span className={`serif ${styles.doorFigure}`}>{d.figure}</span>
              <span className={styles.doorUnit}>{d.unit}</span>
              <span className={styles.doorLine}>{d.line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
