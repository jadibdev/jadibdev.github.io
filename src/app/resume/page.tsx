import type { Metadata } from "next";
import Link from "next/link";
import { oss } from "@/lib/oss";
import { products } from "@/content/products";
import { profile, SUMMARY, WORKFLOW, EARLIER } from "@/content/profile";
import { PrintButton } from "@/components/resume/PrintButton";
import styles from "@/components/resume/resume.module.css";

export const metadata: Metadata = {
  title: "Résumé",
  description: "Résumé: products, merged open-source work, and how I work.",
};

// Built from the same data as the rest of the site, so it can't drift from it.
const fmtMonth = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const fmtDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

const REPO_NAMES: Record<string, string> = {
  "zed-industries/zed": "Zed",
  "PostHog/posthog": "PostHog",
  "vercel/ai": "the Vercel AI SDK",
  "supabase/supabase": "Supabase",
  "BerriAI/litellm": "LiteLLM",
  "crewAIInc/crewAI": "crewAI",
  "run-llama/llama_index": "LlamaIndex",
};
const repoName = (r: string) => REPO_NAMES[r] ?? r;

export default function ResumePage() {
  const prs = oss.items.filter((i) => i.kind === "pr");
  const landed = prs
    .filter((i) => i.status === "landed")
    .sort((a, b) => (b.landedAt ?? "").localeCompare(a.landedAt ?? ""));
  const open = prs.filter((i) => i.status === "open");
  const openRepos = [...new Set(open.map((i) => i.repo))].map(repoName);
  const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0]);

  return (
    <div className={`wrap ${styles.page}`}>
      <div className={styles.actions} data-no-print>
        <span className="mono">résumé · built {fmtDay(oss.generatedAt)}</span>
        <PrintButton />
      </div>

      <article className={styles.sheet}>
        <header className={styles.head}>
          <h1 className={`serif ${styles.name}`}>{profile.name}</h1>
          <p className={`mono ${styles.role}`}>{profile.role}</p>
          {/* Email as plain text; the rest as short labels that link out. */}
          <p className={styles.contact}>
            <span>{profile.email}</span>
            <a href={profile.github}>GitHub</a>
            <a href={profile.linkedin}>LinkedIn</a>
            <a href={profile.site}>Portfolio</a>
          </p>
          <p className={`${styles.printOnly} ${styles.available}`}>
            Looking to work with an engineering team: full-time, part-time, or contract.
          </p>
        </header>

        <p className={`serif ${styles.summary}`}>{SUMMARY}</p>

        <section className={styles.section}>
          <h2 className={`mono ${styles.h2}`}>Products</h2>
          {products.map((p) => (
            <div key={p.slug} className={styles.item}>
              <div className={styles.itemHead}>
                <h3 className={`serif ${styles.itemName}`}>
                  <a href={`https://github.com/${p.repo}`}>{p.name}</a>
                </h3>
                <span className={`mono ${styles.pill}`}>
                  {p.version ? `npm v${p.version}` : "live demo"} · {p.license}
                </span>
              </div>
              <p className={styles.tagline}>
                {p.kind.split(" · ")[0]}: {p.tagline}
                {p.links[0] && !p.links[0].href.includes("npmjs") && (
                  <>
                    {" "}
                    <a href={p.links[0].href}>{new URL(p.links[0].href).host}</a>
                  </>
                )}
              </p>
              <ul className={styles.bullets}>
                {/* Print keeps two claims per product so the PDF stays on two pages. */}
                {p.claims.slice(0, 3).map((c, i) => (
                  <li key={c.text} className={i >= 2 ? styles.screenOnly : undefined}>
                    {c.text}
                  </li>
                ))}
              </ul>
              <p className={`mono ${styles.stack}`}>{p.stack.join(" · ")}</p>
            </div>
          ))}
        </section>

        <section className={styles.section}>
          <h2 className={`mono ${styles.h2}`}>Open source · merged</h2>
          {landed.map((i) => {
            const merged = i.landedVia ?? { number: i.number, url: i.url };
            return (
              <div key={i.url} className={styles.oss}>
                <div className={styles.itemHead}>
                  <a className={`mono ${styles.ossRef}`} href={merged.url}>
                    {repoName(i.repo).replace(/^the /, "")} #{merged.number}
                  </a>
                  <span className={`mono ${styles.ossMeta}`}>
                    merged {fmtMonth(i.landedAt ?? i.closedAt ?? i.createdAt)}
                    {i.landedVia && ` · re-created by a maintainer from my #${i.number}, me as co-author`}
                  </span>
                </div>
                <p className={styles.ossWhat}>{i.summary ?? i.title}</p>
              </div>
            );
          })}
          <p className={styles.note}>
            These are contributions to existing production codebases, not projects I created independently. As of{" "}
            {fmtDay(oss.generatedAt)}, {open.length} more pull requests are in review across {list(openRepos)}. The full
            ledger, including what didn&apos;t land: <Link href="/open-source/">jadibdev.github.io/open-source</Link>
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={`mono ${styles.h2}`}>How I work</h2>
          <p className={`${styles.printOnly} ${styles.body}`}>
            A multi-model AI workflow (Claude, GPT, Gemini, Copilot and open models) that challenges one model&apos;s
            first answer with others. I investigate the codebase, reproduce the behavior, compare implementations,
            write regression tests, run the checks, and iterate through review. AI use is disclosed in every PR I
            submit, and I stand behind the changes I propose.
          </p>
          <div className={styles.screenOnly}>
          <p className={styles.body}>
            I use a multi-model AI workflow involving Claude, GPT, Gemini, Copilot, as well as open source models.
            Rather than relying on one model&apos;s first answer, I use multiple systems to investigate problems,
            propose approaches, challenge assumptions, and review potential solutions.
          </p>
          <ol className={styles.steps}>
            {WORKFLOW.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className={styles.note}>
            AI is an explicit part of my workflow, and I disclose its use in the pull requests I submit. The tools help
            me work. I remain responsible for understanding, evaluating, and standing behind the changes I propose.
          </p>
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={`mono ${styles.h2}`}>Earlier projects · late 2025 – mid 2026</h2>
          <p className={styles.note}>
            I built four AI products. None became commercially successful, but each gave me practical experience taking
            software from an idea to a working implementation.
          </p>
          <p className={`${styles.printOnly} ${styles.earlierInline}`}>
            {EARLIER.map(([n, w], i) => (
              <span key={n}>
                {i > 0 && " "}
                <b>{n}:</b> {w.replace(/\.$/, "")}.
              </span>
            ))}
          </p>
          <dl className={`${styles.screenOnly} ${styles.earlier}`}>
            {EARLIER.map(([n, w]) => (
              <div key={n}>
                <dt className="serif">{n}</dt>
                <dd>{w}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${styles.section} ${styles.screenOnly}`}>
          <h2 className={`mono ${styles.h2}`}>What I&apos;m looking for</h2>
          <p className={styles.body}>
            I&apos;m looking to work with an engineering team in a full-time, part-time, or contract capacity.
          </p>
        </section>

        <p className={`serif ${styles.closing}`}>
          I don&apos;t claim a conventional background. I invite people to look at the work:{" "}
          <a href={profile.site}>jadibdev.github.io</a>
        </p>
      </article>
    </div>
  );
}
