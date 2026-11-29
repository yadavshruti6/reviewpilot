import { notFound } from "next/navigation";
import ReviewResults from "@/app/components/ReviewResults";
import { prisma } from "@/lib/db";
import type { Finding, ReviewResult } from "@/lib/engine/types";

export default async function ReviewPage({ params }: { params: { id: string } }) {
  const review = await prisma.review.findUnique({
    where: { id: params.id },
    include: { findings: true },
  });
  if (!review) notFound();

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
  const ded = { critical: 15, high: 8, medium: 4, low: 1 } as const;
  const result: ReviewResult = {
    score: review.score,
    verdict: review.verdict as ReviewResult["verdict"],
    summary: review.summary,
    findings,
    agentScores: agents.map((agent) => {
      const mine = findings.filter((f) => f.agent === agent);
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

  return (
    <div>
      <p className="text-xs text-slate-500">
        Saved review · {review.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
      </p>
      <ReviewResults result={result} />
    </div>
  );
}
