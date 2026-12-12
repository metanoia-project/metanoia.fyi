import { GITHUB_REPO } from './config/project.js';

const CACHE_KEY = 'metanoia.roadmap.cache';
const CACHE_MS = 5 * 60 * 1000;

export const GROUPS = [
  { label: 'decision', title: 'Decisions' },
  { label: 'stage-1-foundation', title: 'Stage 1 · Foundation' },
  { label: 'stage-2-contracts', title: 'Stage 2 · Contracts' },
  { label: 'stage-3-backend', title: 'Stage 3 · Backend' },
  { label: 'stage-4-frontend', title: 'Stage 4 · Frontend MVP' },
  { label: 'stage-5-launch', title: 'Stage 5 · Launch' },
];

function readCache() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY));
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.rows;
  } catch {
    // ignore broken cache
  }
  return null;
}

export async function loadIssues() {
  const cached = readCache();
  if (cached) return cached;
  const res = await fetch(
    `https://api.github.com/repos/${GITHUB_REPO}/issues?state=all&per_page=100`,
    { headers: { Accept: 'application/vnd.github+json' } },
  );
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const rows = (await res.json())
    .filter((issue) => !issue.pull_request)
    .map((issue) => ({
      number: issue.number,
      title: issue.title,
      state: issue.state,
      url: issue.html_url,
      comments: issue.comments,
      labels: issue.labels.map((label) => label.name),
    }))
    .sort((a, b) => a.number - b.number);
  sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), rows }));
  return rows;
}

export function groupIssues(rows) {
  return GROUPS.map((group) => ({
    ...group,
    rows: rows.filter((row) => row.labels.includes(group.label)),
  })).filter((group) => group.rows.length);
}

export function issuesUrl() {
  return `https://github.com/${GITHUB_REPO}/issues`;
}
