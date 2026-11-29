// GET /api/health — liveness + database connectivity (never crashes if the DB is down).
// force-dynamic: this must run fresh on every request, not serve the build-time snapshot.
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  let db: "connected" | "unavailable" = "unavailable";
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = "connected";
  } catch {
    db = "unavailable";
  }
  return NextResponse.json({ status: "ok", database: db, time: new Date().toISOString() });
}
