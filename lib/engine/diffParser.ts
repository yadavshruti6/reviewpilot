// Parses unified diffs (the format `git diff` and the GitHub API return)
// into per-file lists of added lines with their new-file line numbers.

import type { FileDiff } from "./types";

export function languageForPath(path: string): FileDiff["language"] {
  if (/\.(ts|tsx|mts|cts)$/.test(path)) return "typescript";
  if (/\.(js|jsx|mjs|cjs)$/.test(path)) return "javascript";
  if (/\.py$/.test(path)) return "python";
  return "other";
}

/**
 * Parse a unified diff string.
 * Returns one FileDiff per file that has added lines.
 * Handles `diff --git`, `+++ b/<path>`, `@@ -a,b +c,d @@` hunks,
 * added lines (`+...`), removed lines (`-...`) and context lines.
 */
export function parseDiff(diffText: string): FileDiff[] {
  const files: FileDiff[] = [];
  let current: FileDiff | null = null;
  let newLineNo = 0;

  const finishFile = () => {
    if (current && current.addedLines.length > 0) files.push(current);
    current = null;
  };

  for (const rawLine of diffText.split("\n")) {
    const line = rawLine.replace(/\r$/, "");

    if (line.startsWith("diff --git ")) {
      finishFile();
      continue;
    }
    if (line.startsWith("+++ ")) {
      const path = line
        .slice(4)
        .trim()
        .replace(/^b\//, "")
        .replace(/^"(.*)"$/, "$1");
      if (path === "/dev/null") {
        current = null;
        continue;
      }
      current = { path, language: languageForPath(path), addedLines: [] };
      continue;
    }
    if (line.startsWith("--- ")) continue;
    if (line.startsWith("@@ ")) {
      // @@ -oldStart,oldCount +newStart,newCount @@
      const m = line.match(/\+(\d+)(?:,\d+)? @@/);
      newLineNo = m ? parseInt(m[1], 10) : 0;
      continue;
    }
    if (!current) continue;
    if (line.startsWith("+") && !line.startsWith("+++")) {
      current.addedLines.push({ lineNo: newLineNo, content: line.slice(1) });
      newLineNo++;
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      // Removed line: does not advance the new-file line number.
    } else if (line.startsWith("\\")) {
      // "\ No newline at end of file" — ignore.
    } else {
      // Context line: advances the new-file line number.
      newLineNo++;
    }
  }
  finishFile();
  return files;
}

/** Parse a GitHub PR URL into owner/repo/number, or null if it is not one. */
export function parsePrUrl(url: string): { owner: string; repo: string; pr: number } | null {
  const m = url
    .trim()
    .match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)(?:[/?#].*)?$/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/, ""), pr: parseInt(m[3], 10) };
}
