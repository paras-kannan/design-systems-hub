import { writeFile } from "node:fs/promises";
import path from "node:path";
import { getCatalog } from "../lib/catalog";
import type { CommitWeek, CuratedSystem, LiveData, LiveDataMap, TopIssue } from "../lib/types";

const LIVE_PATH = path.join(process.cwd(), "data", "live.json");

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_HEADERS: Record<string, string> = {
  Accept: "application/vnd.github+json",
  ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
};

const EMPTY_LIVE: LiveData = {
  stars: null,
  open_issues: null,
  last_commit_at: null,
  contributors_count: null,
  latest_release_tag: null,
  latest_release_at: null,
  npm_weekly_downloads: null,
  npm_package_size_kb: null,
  fetched_at: null,
  commit_activity: null,
  top_issues: null,
};

async function fetchCommitActivity(repo: string): Promise<CommitWeek[] | null> {
  const res = await fetch(`https://api.github.com/repos/${repo}/stats/commit_activity`, {
    headers: GITHUB_HEADERS,
  });
  if (res.status === 202 || !res.ok) return null; // stats still computing or failed; next run retries
  const weeks: {
  week: number;
  total: number;
  days: number[];
}[] = await res.json();
  if (!Array.isArray(weeks) || weeks.length === 0) return null;

  const cutoff = Date.now() - 365 * 24 * 60 * 60 * 1000;
  return weeks
    .filter((week) => week.week * 1000 >= cutoff)
    .sort((a, b) => a.week - b.week)
   .map((week) => ({ week: new Date(week.week * 1000).toISOString().slice(0, 10), commits: week.total, days: week.days }));
}

async function fetchTopIssues(repo: string): Promise<TopIssue[] | null> {
  const res = await fetch(
    `https://api.github.com/repos/${repo}/issues?state=open&sort=comments&direction=desc&per_page=10`,
    { headers: GITHUB_HEADERS },
  );
  if (!res.ok) return null;

  const items: Array<{
    number: number;
    title: string;
    comments: number;
    html_url: string;
    pull_request?: unknown;
    labels: Array<{ name: string } | string>;
  }> = await res.json();

  if (!Array.isArray(items)) return null;

  return items
    .filter((item) => !("pull_request" in item))
    .slice(0, 3)
    .map((item) => ({
      number: item.number,
      title: item.title,
      comments: item.comments,
      html_url: item.html_url,
      labels: Array.isArray(item.labels)
        ? item.labels.map((label) => (typeof label === "string" ? label : label.name))
        : [],
    }));
}

async function fetchGithubData(repo: string): Promise<Partial<LiveData>> {
  const repoRes = await fetch(`https://api.github.com/repos/${repo}`, {
    headers: GITHUB_HEADERS,
  });
  if (!repoRes.ok) {
    throw new Error(`GitHub repo fetch failed for ${repo}: ${repoRes.status}`);
  }
  const repoData = await repoRes.json();

  let contributors_count: number | null = null;
  const contributorsRes = await fetch(
    `https://api.github.com/repos/${repo}/contributors?per_page=1&anon=true`,
    { headers: GITHUB_HEADERS },
  );
  if (contributorsRes.ok) {
    const link = contributorsRes.headers.get("link");
    const lastPageMatch = link?.match(/[?&]page=(\d+)>;\s*rel="last"/);
    if (lastPageMatch) {
      contributors_count = Number(lastPageMatch[1]);
    } else {
      const body = await contributorsRes.json();
      contributors_count = Array.isArray(body) ? body.length : null;
    }
  }

  let latest_release_tag: string | null = null;
  let latest_release_at: string | null = null;
  const releaseRes = await fetch(
    `https://api.github.com/repos/${repo}/releases/latest`,
    { headers: GITHUB_HEADERS },
  );
  if (releaseRes.ok) {
    const releaseData = await releaseRes.json();
    latest_release_tag = releaseData.tag_name ?? null;
    latest_release_at = releaseData.published_at ?? null;
  }

  const [commit_activity, top_issues] = await Promise.all([
    fetchCommitActivity(repo),
    fetchTopIssues(repo),
  ]);

  return {
    stars: repoData.stargazers_count ?? null,
    open_issues: repoData.open_issues_count ?? null,
    last_commit_at: repoData.pushed_at ?? null,
    contributors_count,
    latest_release_tag,
    latest_release_at,
    commit_activity,
    top_issues,
  };
}

async function fetchNpmData(pkg: string): Promise<Partial<LiveData>> {
  let npm_weekly_downloads: number | null = null;
  const downloadsRes = await fetch(
    `https://api.npmjs.org/downloads/point/last-week/${pkg}`,
  );
  if (downloadsRes.ok) {
    const body = await downloadsRes.json();
    npm_weekly_downloads = body.downloads ?? null;
  }

  let npm_package_size_kb: number | null = null;
  const sizeRes = await fetch(
    `https://bundlephobia.com/api/size?package=${encodeURIComponent(pkg)}`,
  );
  if (sizeRes.ok) {
    const body = await sizeRes.json();
    if (typeof body.gzip === "number") {
      npm_package_size_kb = Math.round(body.gzip / 1024);
    }
  }

  return { npm_weekly_downloads, npm_package_size_kb };
}

async function fetchOne(system: CuratedSystem): Promise<LiveData> {
  const live: LiveData = { ...EMPTY_LIVE, fetched_at: new Date().toISOString() };

  if (system.github_repo) {
    try {
      Object.assign(live, await fetchGithubData(system.github_repo));
    } catch (err) {
      console.warn(`[${system.id}] GitHub fetch failed:`, (err as Error).message);
    }
  }

  if (system.npm_package) {
    try {
      Object.assign(live, await fetchNpmData(system.npm_package));
    } catch (err) {
      console.warn(`[${system.id}] npm fetch failed:`, (err as Error).message);
    }
  }

  return live;
}

async function main() {
  const systems: CuratedSystem[] = getCatalog();

  const live: LiveDataMap = {};
  for (const system of systems) {
    console.log(`Fetching ${system.id}...`);
    live[system.id] = await fetchOne(system);
    // Stay well under GitHub's unauthenticated/authenticated rate limits.
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  await writeFile(LIVE_PATH, JSON.stringify(live, null, 2) + "\n");
  console.log(`Wrote ${LIVE_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
