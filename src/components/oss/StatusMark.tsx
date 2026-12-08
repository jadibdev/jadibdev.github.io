import { tone, type OssItem } from "@/lib/oss";

/** Small inline glyph: shape = kind, fill = status. Always paired with a text label. */
export function StatusMark({ item, size = 12 }: { item: OssItem; size?: number }) {
  const t = tone(item.status);
  const color = `var(--${t})`;
  const fill = t === "landed" ? color : t === "open" ? "url(#hatch-open)" : "none";
  const c = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ flex: "none" }}>
      {item.kind === "pr" ? (
        <rect x={1} y={c - 3} width={size - 2} height={6} rx={3} fill={fill} stroke={color} strokeWidth={1.5} />
      ) : item.kind === "issue" ? (
        <rect x={c - 3.5} y={c - 3.5} width={7} height={7} transform={`rotate(45 ${c} ${c})`} fill={fill} stroke={color} strokeWidth={1.5} />
      ) : (
        <circle cx={c} cy={c} r={size / 2 - 2} fill={fill} stroke={color} strokeWidth={1.5} />
      )}
    </svg>
  );
}
