// POST /api/review — run a code review.
// Body: { mode: "pr" | "diff" | "sample", prUrl?: string, diff?: string }
// Anonymous reviews work without an account. When the caller is signed in,
// the review is saved to their history and its id is returned.
import { NextResponse } from "next/server";
import { z } from "zod";
import { reviewPr, reviewDiff, reviewSample } from "@/lib/engine";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const Body = z.object({
  mode: z.enum(["pr", "diff", "sample"]),
  prUrl: z.string().optional(),
  diff: z.string().optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request.", details: parsed.error.issues }, { status: 400 });
  }
  const { mode, prUrl, diff } = parsed.data;

  try {
    const result =
      mode === "pr"
        ? await reviewPr(prUrl ?? "")
        : mode === "diff"
          ? await reviewDiff(diff ?? "")
          : await reviewSample();

    const user = await getCurrentUser().catch(() => null);
    let id: string | undefined;
    if (user) {
      const saved = await prisma.review.create({
        data: {
          userId: user.id,
          prTitle: result.pr?.title ?? null,
          prAuthor: result.pr?.author ?? null,
          prUrl: result.pr?.url || null,
          repo: result.pr?.repo ?? null,
          score: result.score,
          verdict: result.verdict,
          summary: result.summary,
          filesCount: result.filesReviewed,
          linesAdded: result.linesAdded,
          durationMs: result.durationMs,
          findings: {
            create: result.findings.map((f) => ({
              ruleId: f.ruleId,
              agent: f.agent,
              severity: f.severity,
              file: f.file,
              line: f.line,
              message: f.message,
              suggestion: f.suggestion,
              code: f.code,
            })),
          },
        },
      });
      id = saved.id;
    }

    return NextResponse.json({ ...result, id: id ?? null });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Review failed.";
    const status = /not found|rate limit|URL|diff/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
