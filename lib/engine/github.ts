// GitHub client — fetches a public PR's diff, metadata and changed-file
// contents through the public GitHub REST API. No auth is required for
// public repos (60 req/hour unauthenticated); an optional GITHUB_TOKEN
// env var raises the limit to 5,000/hour. Nothing is ever written to GitHub.

import { parsePrUrl } from "./diffParser";
import type { FileDiff, PrInfo } from "./types";
import { languageForPath } from "./diffParser";

const API = "https://api.github.com";

function headers(accept: string): Record<string, string> {
  const h: Record<string, string> = {
    Accept: accept,
    "User-Agent": "ReviewPilot/1.0",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function gh<T>(url: string, accept = "application/vnd.github+json"): Promise<T> {
  const res = await fetch(url, { headers: headers(accept), next: { revalidate: 0 } as any });
  if (res.status === 404) throw new Error("PR not found — check the repository, owner and PR number.");
  if (res.status === 403) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    if (remaining === "0") {
      throw new Error(
        "GitHub API rate limit reached (60/hour without a token). Set GITHUB_TOKEN or try again later.",
      );
    }
    throw new Error("GitHub refused the request (403). The repository may be private.");
  }
  if (!res.ok) throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

interface PrMeta {
  title: string;
  user: { login: string };
  html_url: string;
  head: { sha: string };
}

interface PrFile {
  filename: string;
  status: string;
}

export async function fetchPr(prUrl: string): Promise<{
  diff: string;
  files: FileDiff[];
  pr: PrInfo;
}> {
  const parsed = parsePrUrl(prUrl);
  if (!parsed) throw new Error("That does not look like a GitHub pull request URL.");

  const { owner, repo, pr } = parsed;
  const meta = await gh<PrMeta>(`${API}/repos/${owner}/${repo}/pulls/${pr}`);

  const diffRes = await fetch(`${API}/repos/${owner}/${repo}/pulls/${pr}`, {
    headers: headers("application/vnd.github.diff"),
  });
  if (!diffRes.ok) throw new Error(`Could not fetch the PR diff (${diffRes.status}).`);
  const diff = await diffRes.text();
  if (!diff.trim()) throw new Error("This PR has no code changes to review.");

  // Full file contents at the PR head, so AST rules analyse real code
  // (not just the diff fragment). Only for files with code extensions,
  // capped at 20 files to stay inside the unauthenticated rate limit.
  const listed = await gh<PrFile[]>(`${API}/repos/${owner}/${repo}/pulls/${pr}/files?per_page=100`);
  const codeFiles = listed
    .filter((f) => f.status !== "removed")
    .filter((f) => ["javascript", "typescript", "python"].includes(languageForPath(f.filename)))
    .slice(0, 20);

  const contents = new Map<string, string>();
  await Promise.all(
    codeFiles.map(async (f) => {
      try {
        const res = await fetch(
          `${API}/repos/${owner}/${repo}/contents/${encodeURIComponent(f.filename)}?ref=${meta.head.sha}`,
          { headers: headers("application/vnd.github.raw") },
        );
        if (res.ok) contents.set(f.filename, await res.text());
      } catch {
        // Full content is an optimisation; the diff alone is enough.
      }
    }),
  );

  const { parseDiff } = await import("./diffParser");
  const files = parseDiff(diff).map((fd) => ({
    ...fd,
    fullContent: contents.get(fd.path),
  }));

  return {
    diff,
    files,
    pr: {
      title: meta.title,
      author: meta.user.login,
      url: meta.html_url,
      repo: `${owner}/${repo}`,
      headSha: meta.head.sha,
    },
  };
}
