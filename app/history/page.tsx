"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface HistoryItem {
  id: string;
  prTitle: string | null;
  prAuthor: string | null;
  repo: string | null;
  score: number;
  verdict: string;
  filesCount: number;
  createdAt: string;
  _count: { findings: number };
}

const VERDICT_LABEL: Record<string, string> = {
  approve: "Approve",
  comment: "Comment",
  request_changes: "Request changes",
};

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/history")
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error ?? "Could not load history.");
        return r.json();
      })
      .then((d) => setItems(d.reviews))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load history."));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center">
        <p className="text-sm text-slate-300">{error}</p>
        <Link href="/login" className="mt-4 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950">
          Sign in
        </Link>
      </div>
    );
  }

  if (items === null) {
    return <p className="text-center text-sm text-slate-400">Loading your reviews…</p>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center">
        <h1 className="text-xl font-bold">No saved reviews yet</h1>
        <p className="mt-2 text-sm text-slate-400">
          Run a review while signed in and it will appear here.
        </p>
        <Link href="/" className="mt-4 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950">
          Run your first review
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Review history</h1>
      <p className="mt-1 text-sm text-slate-400">{items.length} saved review{items.length === 1 ? "" : "s"}</p>
      <div className="mt-6 space-y-3">
        {items.map((r) => (
          <Link
            key={r.id}
            href={`/review/${r.id}`}
            className="block rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-slate-600"
          >
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{r.prTitle ?? "Pasted diff review"}</span>
              <span className="text-2xl font-bold">{r.score}<span className="text-sm text-slate-400">/100</span></span>
            </span>
            <span className="mt-1 block text-xs text-slate-400">
              {r.repo ? <span className="font-mono">{r.repo}</span> : null}
              {r.prAuthor ? <span> · by {r.prAuthor}</span> : null}
              <span> · {VERDICT_LABEL[r.verdict] ?? r.verdict}</span>
              <span> · {r._count.findings} findings · {r.filesCount} files</span>
              <span> · {new Date(r.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
