// ReviewPilot orchestrator — the multi-agent pipeline.
//   1. Get the diff (GitHub PR URL, pasted diff, or the built-in sample).
//   2. Parse it into per-file added lines.
//   3. Run the four specialist agents (Security, Correctness, Performance,
//      Quality) over every file. Agents are deterministic rule engines;
//      an LLM provider can be plugged in later (bring your own key) — the
//      architecture keeps analysis provider-agnostic.
//   4. Score the findings and decide the verdict.

import { parseDiff } from "./diffParser";
import { analyzeFile } from "./rules";
import { scoreFindings, buildSummary } from "./scoring";
import { fetchPr } from "./github";
import { SAMPLE_DIFF } from "./sampleDiff";
import type { ReviewResult } from "./types";

export async function reviewPr(prUrl: string): Promise<ReviewResult> {
  const started = Date.now();
  const { files, pr } = await fetchPr(prUrl);
  return finish(files, pr, started);
}

export async function reviewDiff(diff: string, title?: string): Promise<ReviewResult> {
  const started = Date.now();
  const files = parseDiff(diff);
  if (files.length === 0) {
    throw new Error("No added lines found in this diff — nothing to review.");
  }
  return finish(files, title ? { title, author: "—", url: "", repo: "" } : undefined, started);
}

export async function reviewSample(): Promise<ReviewResult> {
  const started = Date.now();
  const files = parseDiff(SAMPLE_DIFF);
  return finish(
    files,
    {
      title: "Sample: auth route with planted issues (demo)",
      author: "reviewpilot-demo",
      url: "",
      repo: "reviewpilot/sample",
    },
    started,
  );
}

function finish(
  files: ReturnType<typeof parseDiff>,
  pr: ReviewResult["pr"],
  started: number,
): ReviewResult {
  const findings = files.flatMap((f) => analyzeFile(f));
  const { score, verdict, agentScores } = scoreFindings(findings);
  const linesAdded = files.reduce((n, f) => n + f.addedLines.length, 0);
  const result: ReviewResult = {
    score,
    verdict,
    summary: "",
    findings,
    agentScores,
    filesReviewed: files.length,
    linesAdded,
    durationMs: Date.now() - started,
    pr,
  };
  result.summary = buildSummary(result);
  return result;
}
