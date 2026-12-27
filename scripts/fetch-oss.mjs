#!/usr/bin/env node
// Pulls all open-source activity by one GitHub user (outside their own repos)
// and writes it to data/oss.json for the site to render at build time.
//
// Rule: the ledger reports what GitHub can prove. A PR counts as "landed" only
// if it merged, or a maintainer re-created it in another PR that itself merged
// (verified through the API, not taken from a comment's word).
//
// Token: GITHUB_TOKEN env, else `gh auth token`. Read-only, public data.

import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const USER = process.env.OSS_USER || "jadibdev";
// Orgs that are coursework, not open source.
const EXCLUDE_ORGS = ["microverse-students"];
// Repos under this many stars are classmates' coursework (peer reviews), not
// open source. An override entry with "hidden": false forces one back in.
const MIN_STARS = Number(process.env.OSS_MIN_STARS || 50);

const token =
  process.env.GITHUB_TOKEN ||
  (() => {
    try {
      return execSync("gh auth token", { encoding: "utf8" }).trim();
    } catch {
      return "";
    }
  })();
if (!token) {
  console.error("No GITHUB_TOKEN and `gh auth token` failed.");
  process.exit(1);
}

async function gh(path) {
  const url = path.startsWith("http") ? path : `https://api.github.com${path}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "portfolio-oss-ledger",
      },
    });
    if (res.status === 403 || res.status === 429) {
      const reset = Number(res.headers.get("x-ratelimit-reset") || 0) * 1000;
      const wait = Math.min(Math.max(reset - Date.now(), 2000), 60000);
      console.warn(`rate limited on ${url}, waiting ${Math.round(wait / 1000)}s`);
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`${res.status} ${url}: ${await res.text()}`);
    return res.json();
  }
  throw new Error(`gave up on ${url}`);
}

async function search(q) {
  const items = [];
  for (let page = 1; page <= 10; page++) {
    const r = await gh(
      `/search/issues?q=${encodeURIComponent(q)}&per_page=100&page=${page}&sort=created&order=desc`,
    );
    items.push(...r.items);
    if (r.items.length < 100) break;
  }
  return items;
}

const scope = `-user:${USER} ${EXCLUDE_ORGS.map((o) => `-org:${o}`).join(" ")}`;
const repoOf = (item) => item.repository_url.replace("https://api.github.com/repos/", "");

// Phrases maintainers and bots use when they land a fork PR through another PR.
const LANDED_VIA = [
  /merged your change through #(\d+)/i,
  /re-?created (?:this |it )?(?:in|as) #(\d+)/i,
  /landed (?:it |this )?(?:in|via|through) #(\d+)/i,
];

async function detectLandedVia(repo, number) {
  const comments = (await gh(`/repos/${repo}/issues/${number}/comments?per_page=100`)) || [];
  // Credit the maintainer who did the re-creation, not a bot that announced it.
  const isBot = (c) => c.user?.type === "Bot" || c.user?.login?.endsWith("[bot]");
  const ordered = [...comments.filter((c) => !isBot(c)), ...comments.filter(isBot)];
  for (const c of ordered) {
    if (c.user?.login === USER) continue;
    for (const re of LANDED_VIA) {
      const m = c.body?.match(re);
      if (!m) continue;
      const target = await gh(`/repos/${repo}/pulls/${m[1]}`);
      if (target?.merged_at) {
        return {
          number: Number(m[1]),
          url: target.html_url,
          mergedAt: target.merged_at,
          by: c.user?.login,
          evidenceUrl: c.html_url,
        };
      }
    }
  }
  // A maintainer who carries my PR onto a branch of their own may never comment on mine.
  // Their PR points back at it instead: "Supersedes #N" or "Original contribution by @me in #N".
  const timeline = (await gh(`/repos/${repo}/issues/${number}/timeline?per_page=100`)) || [];
  const claim = new RegExp(`(?:supersedes|replaces) #${number}\\b|original contribution by @${USER}\\b`, "i");
  for (const ev of timeline) {
    const src = ev.event === "cross-referenced" ? ev.source?.issue : null;
    if (!src?.pull_request || src.repository_url?.replace("https://api.github.com/repos/", "") !== repo) continue;
    if (src.user?.login === USER || src.user?.type === "Bot" || !claim.test(src.body || "")) continue;
    const target = await gh(`/repos/${repo}/pulls/${src.number}`);
    if (target?.merged_at) {
      return {
        number: src.number,
        url: target.html_url,
        mergedAt: target.merged_at,
        by: src.user?.login,
        evidenceUrl: target.html_url,
      };
    }
  }
  return null;
}

function readOverrides() {
  try {
    return JSON.parse(readFileSync(join(ROOT, "data/overrides.json"), "utf8"));
  } catch {
    return {};
  }
}

async function main() {
  const overrides = readOverrides();
  console.log(`Searching activity for ${USER}…`);
  const [prs, issues, threads] = await Promise.all([
    search(`is:pr author:${USER} ${scope}`),
    search(`is:issue author:${USER} ${scope}`),
    search(`commenter:${USER} -author:${USER} ${scope}`),
  ]);

  const items = [];

  for (const it of prs) {
    const repo = repoOf(it);
    const pr = await gh(`/repos/${repo}/pulls/${it.number}`);
    const reviews = (await gh(`/repos/${repo}/pulls/${it.number}/reviews?per_page=100`)) || [];
    const reviewers = [
      ...new Set(reviews.map((r) => r.user?.login).filter((l) => l && l !== USER && !l.endsWith("[bot]"))),
    ];
    let status = it.state === "open" ? "open" : pr?.merged_at ? "landed" : "closed";
    let landedVia = null;
    if (status === "closed") {
      landedVia = await detectLandedVia(repo, it.number);
      if (landedVia) status = "landed";
    }
    items.push({
      kind: "pr",
      repo,
      number: it.number,
      title: it.title,
      url: it.html_url,
      status,
      draft: Boolean(pr?.draft),
      createdAt: it.created_at,
      closedAt: it.closed_at,
      landedAt: landedVia?.mergedAt ?? pr?.merged_at ?? null,
      landedVia,
      additions: pr?.additions ?? null,
      deletions: pr?.deletions ?? null,
      changedFiles: pr?.changed_files ?? null,
      commits: pr?.commits ?? null,
      reviewComments: pr?.review_comments ?? null,
      comments: it.comments,
      reviewers,
      approved: reviews.some((r) => r.state === "APPROVED"),
      labels: it.labels.map((l) => l.name),
    });
  }

  for (const it of issues) {
    items.push({
      kind: "issue",
      repo: repoOf(it),
      number: it.number,
      title: it.title,
      url: it.html_url,
      status: it.state === "open" ? "open" : it.state_reason === "completed" ? "resolved" : "closed",
      createdAt: it.created_at,
      closedAt: it.closed_at,
      comments: it.comments,
      labels: it.labels.map((l) => l.name),
    });
  }

  const seen = new Set(items.map((i) => `${i.repo}#${i.number}`));
  for (const it of threads) {
    const key = `${repoOf(it)}#${it.number}`;
    if (seen.has(key)) continue;
    seen.add(key);
    // When I joined the thread, not when someone else opened it.
    const comments = (await gh(`/repos/${repoOf(it)}/issues/${it.number}/comments?per_page=100`)) || [];
    const mine = comments.filter((c) => c.user?.login === USER);
    items.push({
      firstActivityAt: mine[0]?.created_at ?? it.created_at,
      myComments: mine.length,
      kind: it.pull_request ? "review" : "triage",
      repo: repoOf(it),
      number: it.number,
      title: it.title,
      url: it.html_url,
      status:
        it.state === "open"
          ? "open"
          : it.pull_request?.merged_at || it.state_reason === "completed"
            ? "resolved"
            : "closed",
      createdAt: it.created_at,
      closedAt: it.closed_at,
      comments: it.comments,
      labels: it.labels.map((l) => l.name),
    });
  }

  // Hand-written notes and lessons, keyed "owner/repo#number".
  for (const item of items) {
    const o = overrides[`${item.repo}#${item.number}`];
    if (o) Object.assign(item, { summary: o.summary ?? null, note: o.note ?? null, lesson: o.lesson ?? null, hidden: o.hidden ?? false });
  }

  // Repo metadata: stars for the threshold, and for display.
  const repos = {};
  for (const name of new Set(items.map((i) => i.repo))) {
    const r = await gh(`/repos/${name}`);
    repos[name] = { stars: r?.stargazers_count ?? 0, url: r?.html_url ?? `https://github.com/${name}` };
  }

  // A maintainer's re-creation of my PR is the same work, already shown as landed.
  const recreated = new Set(
    items.filter((i) => i.landedVia).map((i) => `${i.repo}#${i.landedVia.number}`),
  );

  const visible = items.filter((i) => {
    const key = `${i.repo}#${i.number}`;
    if (recreated.has(key)) return false;
    const o = overrides[key];
    if (o && o.hidden === false) return true;
    if (i.hidden) return false;
    return repos[i.repo].stars >= MIN_STARS;
  });
  for (const i of visible) i.firstActivityAt ??= i.createdAt;
  visible.sort((a, b) => b.firstActivityAt.localeCompare(a.firstActivityAt));

  const out = {
    user: USER,
    generatedAt: new Date().toISOString(),
    source: "GitHub REST API",
    minStars: MIN_STARS,
    repos: Object.fromEntries(Object.entries(repos).filter(([n]) => visible.some((i) => i.repo === n))),
    items: visible,
  };
  mkdirSync(join(ROOT, "data"), { recursive: true });
  writeFileSync(join(ROOT, "data/oss.json"), JSON.stringify(out, null, 2) + "\n");

  const count = (k, s) => visible.filter((i) => i.kind === k && (!s || i.status === s)).length;
  console.log(
    `PRs: ${count("pr")} (landed ${count("pr", "landed")}, open ${count("pr", "open")}, closed ${count("pr", "closed")}) · ` +
      `issues: ${count("issue")} · review/triage threads: ${count("review") + count("triage")}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
