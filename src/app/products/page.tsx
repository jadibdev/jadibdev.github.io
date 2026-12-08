import type { Metadata } from "next";
import { products } from "@/content/products";
import { CaseFile } from "@/components/products/CaseFile";
import styles from "@/components/products/products.module.css";

export const metadata: Metadata = {
  title: "Products",
  description: "Finished products, each with a case file: the problem, what it claims, the proof, and what it doesn't do yet.",
};

export default function ProductsPage() {
  return (
    <div className={styles.page}>
      <section className={`wrap ${styles.intro}`}>
        <p className={`mono ${styles.kicker}`}>case files · finished work only</p>
        <h1 className={`serif ${styles.h1}`}>Products</h1>
        <p className={styles.lede}>
          Things I&apos;ve finished. Each one has a case file: the problem it solves, what it claims, where the proof
          lives in the code, and what it doesn&apos;t do yet.
        </p>
        <ol className={styles.index}>
          {products.map((p, i) => (
            <li key={p.slug}>
              <a href={`#${p.slug}`} className={styles.indexLink}>
                <span className={`mono ${styles.indexNum}`}>{String(i + 1).padStart(2, "0")}</span>
                <span className={`serif ${styles.indexName}`}>{p.name}</span>
                <span className={styles.indexKind}>{p.kind}</span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      {products.map((p, i) => (
        <CaseFile key={p.slug} product={p} index={i + 1} />
      ))}
    </div>
  );
}
