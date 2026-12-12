import type { Metadata } from "next";
import Link from "next/link";
import { oss } from "@/lib/oss";
import { profile, WORKFLOW, EARLIER } from "@/content/profile";
import styles from "@/components/about/about.module.css";

export const metadata: Metadata = {
  title: "About",
  description: "How I got here, how I work with AI, and what I'm looking for.",
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

export default function AboutPage() {
  const landed = oss.items
    .filter((i) => i.kind === "pr" && i.status === "landed")
    .sort((a, b) => (b.landedAt ?? "").localeCompare(a.landedAt ?? ""));
  const inReview = oss.items.filter((i) => i.kind === "pr" && i.status === "open").length;

  return (
    <article className={styles.page}>
      <header className={`wrap ${styles.hero}`}>
        <div className={styles.heroText}>
          <p className={`mono ${styles.kicker}`}>about · {profile.role}</p>
          <h1 className={`serif ${styles.h1}`}>
            I&apos;ve been building software since 2013, when I wrote my first line of C.
          </h1>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp */}
        <img
          src="/about/portrait-800.webp"
          alt={`Portrait of ${profile.name}`}
          width={800}
          height={800}
          className={styles.portrait}
        />
      </header>

      <section className={`wrap ${styles.split}`}>
        <h2 className={`mono ${styles.label}`}>The route</h2>
        <div className={styles.body}>
          <p>
            I took an unconventional route into software. I spent years learning, experimenting, and building
            projects, but never established a traditional software engineering career or turned those projects into
            successful businesses.
          </p>
          <p className={`serif ${styles.pull}`}>AI changed what I could execute.</p>
          <p>
            Today, I use AI extensively to investigate codebases, solve engineering problems, evaluate
            implementations, and contribute to software used by other developers. I&apos;m putting that approach to
            the test in established open-source projects, where changes have to work within existing architectures
            and withstand tests, CI, and maintainer review.
          </p>
        </div>
      </section>

      <section className={`wrap ${styles.split}`}>
        <h2 className={`mono ${styles.label}`}>Landed contributions</h2>
        <div className={styles.body}>
          <ol className={styles.landed}>
            {landed.map((i) => {
              const merged = i.landedVia ?? { number: i.number, url: i.url };
              return (
                <li key={i.url} className={styles.landedItem}>
                  <div className={`mono ${styles.landedRef}`}>
                    <a href={merged.url}>
                      {i.repo} #{merged.number}
                    </a>
                    <span>merged {fmt(i.landedAt ?? i.closedAt ?? i.createdAt)}</span>
                    {i.landedVia && <span>re-created by {i.landedVia.by} from my #{i.number}</span>}
                  </div>
                  <p>{i.summary ?? i.title}</p>
                  <Link href={`/open-source/#r=${i.repo}/${i.number}`} className={`mono ${styles.receiptLink}`}>
                    receipt →
                  </Link>
                </li>
              );
            })}
          </ol>
          <p className={styles.muted}>
            These are contributions to existing production codebases, not projects I created independently.{" "}
            {inReview} more are in review; the <Link href="/open-source/">open-source ledger</Link> has all of it,
            including what didn&apos;t land.
          </p>
        </div>
      </section>

      <section className={`wrap ${styles.split}`}>
        <h2 className={`mono ${styles.label}`}>How I work</h2>
        <div className={styles.body}>
          <p>
            I use a multi-model AI workflow involving Claude, GPT, Gemini, Copilot, as well as open source models.
            Rather than relying on one model&apos;s first answer, I use multiple systems to investigate problems,
            propose approaches, challenge assumptions, and review potential solutions.
          </p>
          <ol className={styles.steps}>
            {WORKFLOW.map((s, i) => (
              <li key={s}>
                <span className={`mono ${styles.stepNum}`}>{String(i + 1).padStart(2, "0")}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <p>AI is an explicit part of my workflow. I disclose its use in the pull requests I submit.</p>
          <p className={`serif ${styles.pull}`}>
            The tools help me work. I remain responsible for understanding, evaluating, and standing behind the
            changes I propose.
          </p>
        </div>
      </section>

      <section className={`wrap ${styles.split}`}>
        <h2 className={`mono ${styles.label}`}>Earlier projects</h2>
        <div className={styles.body}>
          <p>
            Between late 2025 and mid-2026, I built four AI products. None became commercially successful, but each
            gave me practical experience taking software from an idea to a working implementation.
          </p>
          <dl className={styles.earlier}>
            {EARLIER.map(([name, what]) => (
              <div key={name}>
                <dt className="serif">{name}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.muted}>
            What I&apos;ve finished since is on the <Link href="/products/">products</Link> page.
          </p>
        </div>
      </section>

      <section className={`wrap ${styles.split}`}>
        <h2 className={`mono ${styles.label}`}>What I&apos;m working toward</h2>
        <div className={styles.body}>
          <p>
            I believe AI is changing how software gets built, and that the ability to direct, evaluate, and verify
            AI-generated work will become an increasingly important engineering skill. I&apos;m building that
            capability through real contributions, public feedback, and increasingly challenging problems.
          </p>
          <p>
            I&apos;m looking to work with an engineering team in a full-time, part-time, or contract capacity.
          </p>
        </div>
      </section>

      <section className={`wrap ${styles.closing}`}>
        <p className={`serif ${styles.closingLine}`}>
          I don&apos;t claim a conventional background. I invite people to look at the work.
        </p>
        <ul className={styles.contact}>
          <li>
            <a href={`mailto:${profile.email}`}>
              <span className="mono">email</span>
              {profile.email}
            </a>
          </li>
          <li>
            <a href={profile.github}>
              <span className="mono">github</span>
              github.com/jadibdev
            </a>
          </li>
          <li>
            <a href={profile.linkedin}>
              <span className="mono">linkedin</span>
              in/mohamed-jadib
            </a>
          </li>
          <li>
            <Link href="/resume/">
              <span className="mono">résumé</span>
              One page, printable
            </Link>
          </li>
        </ul>
      </section>
    </article>
  );
}
