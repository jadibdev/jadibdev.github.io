"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { endOf, itemId, KIND_LABEL, STATUS_LABEL, tone, type OssItem } from "@/lib/oss";
import styles from "./oss.module.css";

const GUTTER_WIDE = 176;
const GUTTER_NARROW = 112;
const PAD_R = 28;
const ROW = 18;
const LANE_PAD = 10;
const AXIS = 34;
const MIN_PLOT = 620;
const DAY = 86_400_000;

interface Props {
  items: OssItem[];
  repos: Record<string, { stars: number; url: string }>;
  start: number;
  now: number;
  selectedId: string | null;
  onSelect: (i: OssItem) => void;
  onRepo: (repo: string) => void;
}

interface Placed {
  item: OssItem;
  x0: number;
  x1: number;
  y: number;
}

const fmt = (t: number) =>
  new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const fmtStars = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));

export function Timeline({ items, repos, start, now, selectedId, onSelect, onRepo }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(1072);
  // Repo names sit in a fixed column; only the plot scrolls on narrow screens.
  const GUTTER = cw < 560 ? GUTTER_NARROW : GUTTER_WIDE;
  const width = Math.max(cw, GUTTER + MIN_PLOT);
  const [hover, setHover] = useState<{ p: Placed; cx: number; cy: number } | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setCw(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // On narrow screens the chart scrolls; open it on the recent end, where the live work is.
  useEffect(() => {
    const sc = scrollRef.current;
    if (sc && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = sc.scrollWidth;
  }, [width, items.length]);

  const end = now + 4 * DAY;
  const x = (t: number) => GUTTER + ((Math.max(t, start) - start) / (end - start)) * (width - GUTTER - PAD_R);

  const { lanes, height } = useMemo(() => {
    const byRepo = new Map<string, OssItem[]>();
    for (const i of items) byRepo.set(i.repo, [...(byRepo.get(i.repo) ?? []), i]);
    // Lanes ordered by most recent activity, so what's live sits on top.
    const order = [...byRepo.entries()].sort(
      (a, b) => Math.max(...b[1].map((i) => endOf(i, now))) - Math.max(...a[1].map((i) => endOf(i, now))),
    );
    type Row = Placed & { row: number };
    const lanes: { repo: string; y: number; h: number; placed: Row[] }[] = [];
    let y = AXIS;
    for (const [repo, list] of order) {
      // Greedy interval packing: a mark takes the first row it doesn't overlap.
      const rowsEnd: number[] = [];
      const placed: Row[] = [];
      for (const item of [...list].sort((a, b) => Date.parse(a.firstActivityAt) - Date.parse(b.firstActivityAt))) {
        const x0 = x(Date.parse(item.kind === "pr" ? item.createdAt : item.firstActivityAt));
        const x1 = item.kind === "pr" ? Math.max(x(endOf(item, now)), x0 + 8) : x0;
        const reach0 = x0 - (item.kind === "pr" ? 0 : 6);
        let row = rowsEnd.findIndex((e) => e + 3 <= reach0);
        if (row === -1) row = rowsEnd.push(-Infinity) - 1;
        rowsEnd[row] = x1 + 6;
        placed.push({ item, x0, x1, y: 0, row });
      }
      const laneH = rowsEnd.length * ROW + LANE_PAD * 2;
      for (const p of placed) p.y = y + LANE_PAD + p.row * ROW + ROW / 2;
      lanes.push({ repo, y, h: laneH, placed });
      y += laneH;
    }
    return { lanes, height: y + 8 };
    // x depends on width/start; recompute with them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, width, start, now, GUTTER]);

  const ticks = useMemo(() => {
    const out: { t: number; label: string }[] = [];
    const span = end - start;
    const step = span > 400 * DAY ? 3 : 1;
    const d = new Date(start);
    // Short windows get mid-month ticks too, so the axis never shows one lone label.
    if (span < 150 * DAY) {
      let t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
      while (t.getTime() < end) {
        for (const day of [1, 15]) {
          const tt = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), day);
          if (tt > start && tt < end)
            out.push({
              t: tt,
              label: day === 1 ? new Date(tt).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }) : "15",
            });
        }
        t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1));
      }
      // A leading "15" needs its month to be readable.
      if (out[0]?.label === "15")
        out[0].label = new Date(out[0].t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
      return out;
    }
    let m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
    while (m.getTime() < end) {
      if (m.getUTCMonth() % step === 0)
        out.push({
          t: m.getTime(),
          label: m.toLocaleDateString("en-US", {
            month: "short",
            ...(m.getUTCMonth() === 0 || step > 1 ? { year: "2-digit" } : {}),
            timeZone: "UTC",
          }),
        });
      m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1));
    }
    return out;
  }, [start, end]);

  // Same wrapper element either way, so the ResizeObserver keeps watching it.
  if (items.length === 0) {
    return (
      <div ref={wrapRef} className={styles.timelineWrap}>
        <div className={styles.empty}>Nothing matches these filters.</div>
      </div>
    );
  }

  let n = 0;
  const plotW = width - GUTTER;
  return (
    <div ref={wrapRef} className={styles.timelineWrap}>
      <div className={styles.split}>
        <svg width={GUTTER} height={height} className={styles.gutter} aria-label="Repositories">
          {lanes.map((lane, li) => {
            const [owner, name] = lane.repo.split("/");
            return (
              <g key={lane.repo}>
                {li % 2 === 0 && <rect x={0} y={lane.y} width={GUTTER} height={lane.h} className={styles.laneBand} />}
                <line x1={0} x2={GUTTER} y1={lane.y} y2={lane.y} className={styles.laneRule} />
                <g
                  className={styles.laneLabel}
                  onClick={() => onRepo(lane.repo)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Filter to ${lane.repo}`}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onRepo(lane.repo))}
                >
                  <rect x={0} y={lane.y} width={GUTTER} height={lane.h} fill="transparent" />
                  <text x={12} y={lane.y + LANE_PAD + 11} className={styles.laneName}>
                    {name}
                  </text>
                  <text x={12} y={lane.y + LANE_PAD + 25} className={`mono ${styles.laneOwner}`}>
                    {GUTTER === GUTTER_WIDE ? `${owner} · ` : ""}★{fmtStars(repos[lane.repo]?.stars ?? 0)}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
        <div ref={scrollRef} className={styles.timelineScroll}>
          <svg
            width={plotW}
            height={height}
            className={`${styles.timeline} ${hover ? styles.dimming : ""}`}
            role="img"
            aria-label={`Timeline of ${items.length} items across ${lanes.length} repositories. The list below has every item.`}
          >
            <g transform={`translate(${-GUTTER} 0)`}>
              {lanes.map((lane, li) => (
                <g key={lane.repo}>
                  {li % 2 === 0 && <rect x={GUTTER} y={lane.y} width={plotW} height={lane.h} className={styles.laneBand} />}
                  <line x1={GUTTER} x2={width} y1={lane.y} y2={lane.y} className={styles.laneRule} />
                </g>
              ))}
              {ticks.map((t) => (
                <g key={t.t}>
                  <line x1={x(t.t)} x2={x(t.t)} y1={AXIS - 6} y2={height} className={styles.grid} />
                  {/* The "verified" label wins over a month label it would collide with. */}
                  {(x(now) - x(t.t) > 110 || x(t.t) > x(now)) && (
                    <text x={x(t.t) + 5} y={AXIS - 14} className={`mono ${styles.tick}`}>
                      {t.label}
                    </text>
                  )}
                </g>
              ))}
              <line x1={x(now)} x2={x(now)} y1={AXIS - 22} y2={height} className={styles.today} />
              <text x={x(now) - 5} y={AXIS - 14} textAnchor="end" className={`mono ${styles.todayLabel}`}>
                verified {fmt(now)}
              </text>
              {lanes.map((lane) =>
                lane.placed.map((p) => {
                  const idx = n++;
                  const id = itemId(p.item);
                  return (
                    <Mark
                      key={id}
                      p={p}
                      idx={idx}
                      reduce={!!reduce}
                      nowX={x(now)}
                      selected={selectedId === id}
                      hovered={hover?.p.item === p.item}
                      onEnter={(cx, cy) => setHover({ p, cx: cx - GUTTER, cy })}
                      onLeave={() => setHover(null)}
                      onSelect={() => onSelect(p.item)}
                    />
                  );
                }),
              )}
            </g>
          </svg>
          {hover && <Tooltip hover={hover} width={plotW} />}
        </div>
      </div>
    </div>
  );
}

function Mark({
  p,
  idx,
  reduce,
  nowX,
  selected,
  hovered,
  onEnter,
  onLeave,
  onSelect,
}: {
  p: Placed;
  idx: number;
  reduce: boolean;
  nowX: number;
  selected: boolean;
  hovered: boolean;
  onEnter: (cx: number, cy: number) => void;
  onLeave: () => void;
  onSelect: () => void;
}) {
  const { item, x0, x1, y } = p;
  const t = tone(item.status);
  const color = `var(--${t})`;
  const delay = reduce ? 0 : Math.min(idx * 0.018, 0.6);
  const label = `${KIND_LABEL[item.kind]} ${item.repo}#${item.number}, ${STATUS_LABEL[item.status]}: ${item.title}`;
  const cls = `${styles.mark} ${selected ? styles.markSelected : ""} ${hovered ? styles.markHover : ""}`;
  const hit = { x: Math.min(x0, x1) - 8, w: Math.max(x1 - x0, 0) + 16 };

  const common = {
    className: cls,
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onMouseEnter: () => onEnter((x0 + x1) / 2, y),
    onMouseLeave: onLeave,
    onFocus: () => onEnter((x0 + x1) / 2, y),
    onBlur: onLeave,
    onClick: onSelect,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect();
      }
    },
  } as const;

  if (item.kind === "pr") {
    const w = x1 - x0;
    return (
      <g {...common}>
        <rect x={hit.x} y={y - 9} width={hit.w} height={18} fill="transparent" />
        {selected && <rect x={x0 - 4} y={y - 8} width={w + 8} height={16} rx={8} className={styles.selRing} />}
        <motion.rect
          x={x0}
          y={y - (t === "landed" ? 4 : 3.25)}
          width={w}
          height={t === "landed" ? 8 : 6.5}
          rx={t === "landed" ? 4 : 3.25}
          fill={t === "landed" ? color : t === "open" ? "url(#hatch-open)" : "var(--paper)"}
          stroke={t === "landed" ? "none" : color}
          strokeWidth={1.5}
          initial={reduce ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformBox: "fill-box", originX: 0 }}
        />
        {t === "landed" && (
          <motion.circle
            cx={x1}
            cy={y}
            r={4.5}
            fill={color}
            className={styles.cap}
            initial={reduce ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.35, delay: delay + 0.6 }}
            style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
          />
        )}
        {t === "open" && Math.abs(x1 - nowX) < 1 && (
          <circle cx={x1} cy={y} r={3} fill={color} className={styles.pulse} />
        )}
        {t === "closed" && (
          <path
            d={`M${x1 - 2.5} ${y - 2.5} L${x1 + 2.5} ${y + 2.5} M${x1 + 2.5} ${y - 2.5} L${x1 - 2.5} ${y + 2.5}`}
            stroke="var(--ink-3)"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        )}
      </g>
    );
  }

  const fill = t === "landed" ? color : t === "open" ? "url(#hatch-open)" : "var(--paper)";
  return (
    <g {...common}>
      <rect x={x0 - 9} y={y - 9} width={18} height={18} fill="transparent" />
      {selected && <circle cx={x0} cy={y} r={8.5} className={styles.selRing} />}
      <motion.g
        initial={reduce ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, delay: delay + 0.2 }}
        style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
      >
        {item.kind === "issue" ? (
          <rect
            x={x0 - 4}
            y={y - 4}
            width={8}
            height={8}
            transform={`rotate(45 ${x0} ${y})`}
            fill={fill}
            stroke={color}
            strokeWidth={1.5}
          />
        ) : (
          <circle cx={x0} cy={y} r={4.25} fill={fill} stroke={color} strokeWidth={1.5} />
        )}
      </motion.g>
    </g>
  );
}

function Tooltip({ hover, width }: { hover: { p: Placed; cx: number; cy: number }; width: number }) {
  const { item } = hover.p;
  const left = Math.min(Math.max(hover.cx, 150), Math.max(width - 150, 150));
  const below = hover.cy < 120;
  const span =
    item.kind === "pr"
      ? `${fmt(Date.parse(item.createdAt))} → ${
          item.status === "open" ? "still open" : fmt(Date.parse(item.landedAt ?? item.closedAt ?? item.createdAt))
        }`
      : fmt(Date.parse(item.firstActivityAt));
  return (
    <div
      className={styles.tooltip}
      style={{ left, top: hover.cy, transform: `translate(-50%, ${below ? "16px" : "calc(-100% - 16px)"})` }}
      role="status"
    >
      <div className={`mono ${styles.ttRef}`}>
        {KIND_LABEL[item.kind]} · {item.repo}#{item.number}
      </div>
      <div className={styles.ttTitle}>{item.title}</div>
      <div className={`mono ${styles.ttMeta}`}>
        <span className={styles[`t_${tone(item.status)}`]}>{STATUS_LABEL[item.status]}</span>
        {item.landedVia && <span> via #{item.landedVia.number}</span>} · {span}
      </div>
      <div className={`mono ${styles.ttHint}`}>click for the receipt</div>
    </div>
  );
}
