// ReviewPilot engine types — shared by the API routes, the UI and the tests.

export type AgentId = "security" | "correctness" | "performance" | "quality";
export type Severity = "critical" | "high" | "medium" | "low";
export type Verdict = "approve" | "comment" | "request_changes";

export interface AddedLine {
  lineNo: number;
  content: string;
}

export interface FileDiff {
  /** Repository-relative path, e.g. "src/routes/auth.ts" */
  path: string;
  language: "javascript" | "typescript" | "python" | "other";
  addedLines: AddedLine[];
  /** Full file content at the PR head (GitHub path only). Lets AST rules run on real code. */
  fullContent?: string;
}

export interface Finding {
  ruleId: string;
  agent: AgentId;
  severity: Severity;
  file: string;
  line: number;
  message: string;
  suggestion: string;
  /** The offending source line (trimmed). */
  code: string;
}

export interface AgentScore {
  agent: AgentId;
  score: number;
  findings: number;
}

export interface PrInfo {
  title: string;
  author: string;
  url: string;
  repo: string;
  headSha?: string;
}

export interface ReviewResult {
  score: number;
  verdict: Verdict;
  summary: string;
  findings: Finding[];
  agentScores: AgentScore[];
  filesReviewed: number;
  linesAdded: number;
  durationMs: number;
  pr?: PrInfo;
}

export const AGENT_LABELS: Record<AgentId, string> = {
  security: "Security Agent",
  correctness: "Correctness Agent",
  performance: "Performance Agent",
  quality: "Quality Agent",
};

export const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const SEVERITY_DEDUCTION: Record<Severity, number> = {
  critical: 15,
  high: 8,
  medium: 4,
  low: 1,
};
