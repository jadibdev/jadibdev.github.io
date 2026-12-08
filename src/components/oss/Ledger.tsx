"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { itemId, KIND_LABEL, STATUS_LABEL, tone, type OssData, type OssItem } from "@/lib/oss";
import { Timeline } from "./Timeline";
import { Receipt } from "./Receipt";
import { StatusMark } from "./StatusMark";
import styles from "./oss.module.css";

type ToneFilter = "all" | "landed" | "open" | "closed";
type KindFilter = "all" | "pr" | "issue" | "thread";
type Range = "6m" | "all";

const DAY = 86_400_000;
const HASH_PREFIX = "#r=";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function Ledger({ data }: { data: OssData }) {
  // The page is static; "now" is when the data was verified, so the chart
  // never claims an open PR has run longer than GitHub last confirmed.
  const now = Date.parse(data.generatedAt);
  const [toneF, setToneF] = useState<ToneFilter>("all");
  const [kindF, setKindF] = useState<KindFilter>("all");
  const [repoF, setRepoF] = useState<string | null>(null);
  const [range, setRange] = useState<Range>("6m");
  const [selected, setSelected] = useState<OssItem | null>(null);

  const byId = useMemo(() => new Map(data.items.map((i) => [itemId(i), i])), [data.items]);

  // Deep links: #r=owner/repo/123 opens that receipt; Back closes it.
  useEffect(() => {
    const sync = () => {
      const h = decodeURIComponent(window.location.hash);
      if (!h.startsWith(HASH_PREFIX)) return setSelected(null);
      const [owner, repo, num] = h.slice(HASH_PREFIX.length).split("/");
      setSelected(byId.get(`${owner}/${repo}#${num}`) ?? null);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [byId]);

  const open = useCallback((i: OssItem) => {
    const hash = `${HASH_PREFIX}${i.repo}/${i.number}`;
    if (window.location.hash !== hash) window.history.pushState({ receipt: true }, "", hash);
    setSelected(i);
  }, []);

  const close = useCallback(() => {
    if (window.history.state?.receipt) window.history.back();
    else {
      window.history.replaceState(null, "", window.location.pathname);
      setSelected(null);
    }
  }, []);

  // Fit the axis to the activity itself: the window's earliest item, not its edge.
  const startOf = (i: OssItem) => Date.parse(i.kind === "pr" ? i.createdAt : i.firstActivityAt);
  const starts = data.items.map(startOf);
  const rangeStart =
    (range === "6m"
      ? Math.min(...starts.filter((t) => t >= now - 183 * DAY), now - 30 * DAY)
      : Math.min(...starts)) - 7 * DAY;

  const filtered = useMemo(
    () =>
      data.items.filter((i) => {
        if (toneF !== "all" && tone(i.status) !== toneF) return false;
        if (kindF === "pr" && i.kind !== "pr") return false;
        if (kindF === "issue" && i.kind !== "issue") return false;
        if (kindF === "thread" && i.kind !== "review" && i.kind !== "triage") return false;
        if (repoF && i.repo !== repoF) return false;
        return true;
      }),
    [data.items, toneF, kindF, repoF],
  );

  const inRange = filtered.filter((i) => i.kind !== "pr" ? Date.parse(i.firstActivityAt) >= rangeStart : (i.status === "open" || Date.parse(i.landedAt ?? i.closedAt ?? i.createdAt) >= rangeStart));
  const earlier = filtered.length - inRange.length;

  const prs = data.items.filter((i) => i.kind === "pr");
  const count = (s: string) => prs.filter((i) => i.status === s).length;
  const threads = data.items.filter((i) => i.kind !== "pr");
  const repoCount = Object.keys(data.repos).length;

  const stat = (n: number, label: string, f: ToneFilter, cls?: string) => (
    <button
      type="button"
      className={`${styles.stat} ${toneF === f && kindF === "pr" ? styles.statOn : ""}`}
      onClick={() => {
        const on = toneF === f && kindF === "pr";
        setToneF(on ? "all" : f);
        setKindF(on ? "all" : "pr");
      }}
      aria-pressed={toneF === f && kindF === "pr"}
    >
      <span className={`serif ${styles.statNum} ${cls ?? ""}`}>{n}</span>
      <span className={styles.statLabel}>{label}</span>
    </button>
  );

  return (
    <div className={styles.page}>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
        <defs>
          <pattern id="hatch-open" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="4" height="4" fill="color-mix(in oklab, var(--open) 14%, var(--paper))" />
            <line x1="0" y1="0" x2="0" y2="4" stroke="var(--open)" strokeWidth="1.6" />
          </pattern>
        </defs>
      </svg>
      <section className={`wrap ${styles.intro}`}>
        <p className={`mono ${styles.kicker}`}>ledger · {data.user} · outside my own repos</p>
        <h1 className={`serif ${styles.h1}`}>Open source</h1>
        <p className={styles.lede}>
          Every pull request, issue and review thread I&apos;ve put into projects I don&apos;t own. That includes
          what landed, what&apos;s still in review, and what got closed. The data comes from the GitHub API on every
          build, and nothing that didn&apos;t land is left out.
        </p>

        <div className={styles.stats}>
          {stat(prs.length, "pull requests", "all")}
          {stat(count("landed"), "landed", "landed", styles.cLanded)}
          {stat(count("open"), "in review", "open", styles.cOpen)}
          {stat(count("closed"), "closed", "closed", styles.cClosed)}
          <div className={styles.statStatic}>
            <span className={`serif ${styles.statNum}`}>{threads.length}</span>
            <span className={styles.statLabel}>issues & threads</span>
          </div>
          <div className={styles.statStatic}>
            <span className={`serif ${styles.statNum}`}>{repoCount}</span>
            <span className={styles.statLabel}>repositories</span>
          </div>
        </div>
      </section>

      <section className={`wrap ${styles.board}`} aria-label="Activity timeline">
        <div className={styles.filters} role="toolbar" aria-label="Filters">
          <Seg
            label="Status"
            value={toneF}
            onChange={setToneF}
            options={[
              ["all", "All"],
              ["landed", "Landed"],
              ["open", "Open"],
              ["closed", "Closed"],
            ]}
          />
          <Seg
            label="Type"
            value={kindF}
            onChange={setKindF}
            options={[
              ["all", "All"],
              ["pr", "Pull requests"],
              ["issue", "Issues"],
              ["thread", "Reviews & triage"],
            ]}
          />
          <Seg
            label="Range"
            value={range}
            onChange={setRange}
            options={[
              ["6m", "6 months"],
              ["all", "All time"],
            ]}
          />
          {repoF && (
            <button type="button" className={styles.chip} onClick={() => setRepoF(null)}>
              <span className="mono">{repoF}</span> <span aria-hidden>×</span>
              <span className="sr-only">Clear repository filter</span>
            </button>
          )}
        </div>

        <Legend />

        <Timeline
          items={inRange}
          repos={data.repos}
          start={rangeStart}
          now={now}
          selectedId={selected ? itemId(selected) : null}
          onSelect={open}
          onRepo={(r) => setRepoF((cur) => (cur === r ? null : r))}
        />

        {earlier > 0 && (
          <p className={styles.note}>
            {earlier} earlier {earlier === 1 ? "item is" : "items are"} outside this range.{" "}
            <button type="button" className={styles.linkBtn} onClick={() => setRange("all")}>
              Show all time
            </button>
          </p>
        )}
      </section>

      <section className={`wrap ${styles.list}`} aria-label="All items">
        <h2 className={`serif ${styles.h2}`}>
          Every item <span className={styles.h2Count}>{filtered.length}</span>
        </h2>
        <ol className={styles.rows}>
          {filtered.map((i) => (
            <li key={itemId(i)}>
              <button type="button" className={styles.row} onClick={() => open(i)}>
                <span className={styles.rowStatus}>
                  <StatusMark item={i} />
                  <span>{STATUS_LABEL[i.status]}</span>
                </span>
                <span className={`mono ${styles.rowKind}`}>{KIND_LABEL[i.kind]}</span>
                <span className={styles.rowMain}>
                  <span className={`mono ${styles.rowRef}`}>
                    {i.repo}#{i.number}
                    {i.landedVia && <span className={styles.via}> → #{i.landedVia.number}</span>}
                  </span>
                  <span className={styles.rowTitle}>{i.title}</span>
                </span>
                <span className={`mono ${styles.rowMeta}`}>
                  {i.kind === "pr" && i.additions != null && (
                    <span>
                      <span className={styles.add}>+{i.additions}</span> <span className={styles.del}>−{i.deletions}</span>
                    </span>
                  )}
                  <span>{fmtDate(i.firstActivityAt)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className={styles.footnote}>
          Peer reviews of classmates&apos; coursework, in repositories under {data.minStars} stars, are left out. A
          fork PR that a maintainer re-created and merged counts as landed only after the API confirms the re-created
          PR merged.
        </p>
      </section>

      <AnimatePresence>
        {selected && <Receipt key={itemId(selected)} item={selected} data={data} onClose={close} />}
      </AnimatePresence>
    </div>
  );
}

function Seg<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  return (
    <div className={styles.seg} role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} className={styles.segBtn} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

function Legend() {
  return (
    <ul className={`mono ${styles.legend}`} aria-label="Legend">
      <li>
        <svg width="26" height="10" aria-hidden>
          <rect x="0" y="1" width="20" height="8" rx="4" fill="var(--landed)" />
          <circle cx="21" cy="5" r="4" fill="var(--landed)" stroke="var(--paper)" strokeWidth="2" />
        </svg>
        PR landed
      </li>
      <li>
        <svg width="26" height="10" aria-hidden>
          <rect x="0.75" y="1.75" width="22" height="6.5" rx="3.25" fill="url(#hatch-open)" stroke="var(--open)" strokeWidth="1.5" />
        </svg>
        PR open
      </li>
      <li>
        <svg width="26" height="10" aria-hidden>
          <rect x="0.75" y="1.75" width="22" height="6.5" rx="3.25" fill="none" stroke="var(--closed)" strokeWidth="1.5" />
        </svg>
        PR closed
      </li>
      <li>
        <svg width="12" height="12" aria-hidden>
          <rect x="2.5" y="2.5" width="7" height="7" transform="rotate(45 6 6)" fill="var(--ink-2)" />
        </svg>
        Issue I opened
      </li>
      <li>
        <svg width="12" height="12" aria-hidden>
          <circle cx="6" cy="6" r="4" fill="var(--ink-2)" />
        </svg>
        Review / triage
      </li>
      <li className={styles.legendHint}>filled = got in · hollow = closed · hatched = open</li>
    </ul>
  );
}
