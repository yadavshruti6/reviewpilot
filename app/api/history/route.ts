// GET /api/history — the signed-in user's saved reviews, newest first.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to see your review history." }, { status: 401 });
  }
  const reviews = await prisma.review.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      prTitle: true,
      prAuthor: true,
      repo: true,
      score: true,
      verdict: true,
      filesCount: true,
      createdAt: true,
      _count: { select: { findings: true } },
    },
  });
  return NextResponse.json({ reviews });
}
