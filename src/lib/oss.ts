import raw from "../../data/oss.json";

export type Kind = "pr" | "issue" | "review" | "triage";
export type Status = "landed" | "open" | "closed" | "resolved";

export interface LandedVia {
  number: number;
  url: string;
  mergedAt: string;
  by?: string;
  evidenceUrl?: string;
}

export interface OssItem {
  kind: Kind;
  repo: string;
  number: number;
  title: string;
  url: string;
  status: Status;
  createdAt: string;
  closedAt: string | null;
  firstActivityAt: string;
  comments?: number;
  myComments?: number;
  labels?: string[];
  draft?: boolean;
  landedAt?: string | null;
  landedVia?: LandedVia | null;
  additions?: number | null;
  deletions?: number | null;
  changedFiles?: number | null;
  commits?: number | null;
  reviewComments?: number | null;
  reviewers?: string[];
  approved?: boolean;
  summary?: string | null;
  note?: string | null;
  lesson?: string | null;
}

export interface OssData {
  user: string;
  generatedAt: string;
  source: string;
  minStars: number;
  repos: Record<string, { stars: number; url: string }>;
  items: OssItem[];
}

export const oss = raw as unknown as OssData;

export const itemId = (i: Pick<OssItem, "repo" | "number">) => `${i.repo}#${i.number}`;

/** Landed / resolved read as the same outcome on the chart: the work got in. */
export const tone = (s: Status): "landed" | "open" | "closed" =>
  s === "resolved" ? "landed" : s;

export const STATUS_LABEL: Record<Status, string> = {
  landed: "Landed",
  resolved: "Resolved",
  open: "Open",
  closed: "Closed",
};

export const KIND_LABEL: Record<Kind, string> = {
  pr: "Pull request",
  issue: "Issue",
  review: "Review",
  triage: "Triage",
};

/** When the item stops on the timeline: landing, closing, or still running. */
export function endOf(i: OssItem, now: number): number {
  if (i.kind !== "pr") return Date.parse(i.firstActivityAt);
  if (i.status === "landed" && i.landedAt) return Date.parse(i.landedAt);
  if (i.closedAt) return Date.parse(i.closedAt);
  return now;
}
