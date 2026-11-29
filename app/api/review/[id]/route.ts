// GET /api/review/[id] — load a saved review with its findings.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import type { Finding, ReviewResult } from "@/lib/engine/types";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const review = await prisma.review.findUnique({
    where: { id: params.id },
    include: { findings: true },
  });
  if (!review) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }
  const findings: Finding[] = review.findings.map((f) => ({
    ruleId: f.ruleId,
    agent: f.agent as Finding["agent"],
    severity: f.severity as Finding["severity"],
    file: f.file,
    line: f.line,
    message: f.message,
    suggestion: f.suggestion,
    code: f.code,
  }));
  const agents = ["security", "correctness", "performance", "quality"] as const;
  const result: ReviewResult = {
    score: review.score,
    verdict: review.verdict as ReviewResult["verdict"],
    summary: review.summary,
    findings,
    agentScores: agents.map((agent) => {
      const mine = findings.filter((f) => f.agent === agent);
      const ded = { critical: 15, high: 8, medium: 4, low: 1 } as const;
      let s = 100;
      for (const f of mine) s -= ded[f.severity];
      return { agent, score: Math.max(0, s), findings: mine.length };
    }),
    filesReviewed: review.filesCount,
    linesAdded: review.linesAdded,
    durationMs: review.durationMs,
    pr: review.prTitle
      ? {
          title: review.prTitle,
          author: review.prAuthor ?? "",
          url: review.prUrl ?? "",
          repo: review.repo ?? "",
        }
      : undefined,
  };
  return NextResponse.json({ ...result, id: review.id, createdAt: review.createdAt });
}
