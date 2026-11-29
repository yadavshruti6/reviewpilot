// Scoring engine — deterministic, explainable, no magic.
// Every finding deducts points by severity; the verdict follows the score
// and the presence of critical findings.

import type { AgentId, AgentScore, Finding, ReviewResult, Verdict } from "./types";
import { SEVERITY_DEDUCTION } from "./types";

export function scoreFindings(findings: Finding[]): {
  score: number;
  verdict: Verdict;
  agentScores: AgentScore[];
} {
  let score = 100;
  for (const f of findings) score -= SEVERITY_DEDUCTION[f.severity];
  score = Math.max(0, score);

  const hasCritical = findings.some((f) => f.severity === "critical");
  let verdict: Verdict;
  if (hasCritical || score < 60) verdict = "request_changes";
  else if (score >= 85) verdict = "approve";
  else verdict = "comment";

  const agents: AgentId[] = ["security", "correctness", "performance", "quality"];
  const agentScores: AgentScore[] = agents.map((agent) => {
    const mine = findings.filter((f) => f.agent === agent);
    let s = 100;
    for (const f of mine) s -= SEVERITY_DEDUCTION[f.severity];
    return { agent, score: Math.max(0, s), findings: mine.length };
  });

  return { score, verdict, agentScores };
}

export function buildSummary(result: Pick<ReviewResult, "score" | "verdict" | "findings">): string {
  const { score, verdict, findings } = result;
  const bySeverity = (s: string) => findings.filter((f) => f.severity === s).length;
  const verdictText =
    verdict === "approve"
      ? "This PR looks good to merge."
      : verdict === "comment"
        ? "This PR needs a few comments addressed before merging."
        : "This PR needs changes before it can be merged.";
  return `${verdictText} Score ${score}/100 — ${bySeverity("critical")} critical, ${bySeverity("high")} high, ${bySeverity("medium")} medium, ${bySeverity("low")} low findings across ${findings.length} issue${findings.length === 1 ? "" : "s"}.`;
}
