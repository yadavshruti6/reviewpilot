"use client";

import { useMemo, useState } from "react";
import type { Finding, ReviewResult, Severity } from "@/lib/engine/types";
import { AGENT_LABELS } from "@/lib/engine/types";

const SEVERITY_STYLE: Record<Severity, string> = {
  critical: "bg-red-500/15 text-red-300 border-red-500/40",
  high: "bg-orange-500/15 text-orange-300 border-orange-500/40",
  medium: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  low: "bg-sky-500/15 text-sky-300 border-sky-500/40",
};

const VERDICT_STYLE: Record<ReviewResult["verdict"], { label: string; cls: string }> = {
  approve: { label: "Approve — ready to merge", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40" },
  comment: { label: "Comment — address feedback first", cls: "bg-amber-500/15 text-amber-300 border-amber-500/40" },
  request_changes: { label: "Request changes — do not merge yet", cls: "bg-red-500/15 text-red-300 border-red-500/40" },
};

function ScoreRing({ score }: { score: number }) {
  const color = score >= 85 ? "#10b981" : score >= 60 ? "#f59e0b" : "#ef4444";
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 128 128" className="h-32 w-32 -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#1e293b" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (score / 100) * c}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold">{score}</span>
        <span className="text-xs text-slate-400">/ 100</span>
      </div>
    </div>
  );
}

function FindingCard({ f }: { f: Finding }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <button onClick={() => setOpen(!open)} className="flex w-full items-start justify-between gap-3 text-left">
        <span>
          <span className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${SEVERITY_STYLE[f.severity]}`}>
              {f.severity}
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
              {AGENT_LABELS[f.agent]}
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-400">
              {f.ruleId}
            </span>
          </span>
          <span className="mt-2 block font-medium leading-snug">{f.message}</span>
          <span className="mt-1 block font-mono text-xs text-slate-400">
            {f.file}:{f.line}
          </span>
        </span>
        <span className="mt-1 shrink-0 text-slate-400">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
          <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs leading-relaxed text-red-200">
            {f.code}
          </pre>
          <p className="text-sm text-slate-300">
            <span className="font-semibold text-emerald-400">Fix: </span>
            {f.suggestion}
          </p>
        </div>
      )}
    </article>
  );
}

export default function ReviewResults({ result, reviewId }: { result: ReviewResult; reviewId?: string | null }) {
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");
  const [agentFilter, setAgentFilter] = useState<string>("all");

  const counts = useMemo(() => {
    const c: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };
    for (const f of result.findings) c[f.severity]++;
    return c;
  }, [result.findings]);

  const filtered = result.findings.filter(
    (f) =>
      (severityFilter === "all" || f.severity === severityFilter) &&
      (agentFilter === "all" || f.agent === agentFilter),
  );

  const verdict = VERDICT_STYLE[result.verdict];

  return (
    <section className="mt-8 space-y-6">
      <div className="flex flex-col gap-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:flex-row sm:items-center">
        <ScoreRing score={result.score} />
        <div className="min-w-0 flex-1">
          <span className={`inline-block rounded-full border px-3 py-1 text-sm font-semibold ${verdict.cls}`}>
            {verdict.label}
          </span>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">{result.summary}</p>
          {result.pr && (
            <p className="mt-2 truncate text-sm text-slate-400">
              {result.pr.repo ? <span className="font-mono">{result.pr.repo}</span> : null}
              {result.pr.title ? <span> — {result.pr.title}</span> : null}
              {result.pr.author ? <span> by {result.pr.author}</span> : null}
            </p>
          )}
          <p className="mt-2 text-xs text-slate-500">
            {result.filesReviewed} file{result.filesReviewed === 1 ? "" : "s"} reviewed ·{" "}
            {result.linesAdded} lines added · {result.durationMs} ms
            {reviewId ? <> · saved as <a className="text-emerald-400 underline" href={`/review/${reviewId}`}>review/{reviewId}</a></> : null}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {result.agentScores.map((a) => (
          <button
            key={a.agent}
            onClick={() => setAgentFilter(agentFilter === a.agent ? "all" : a.agent)}
            className={`rounded-xl border p-4 text-left transition ${
              agentFilter === a.agent
                ? "border-emerald-500 bg-emerald-500/10"
                : "border-slate-800 bg-slate-900/60 hover:border-slate-600"
            }`}
          >
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              {AGENT_LABELS[a.agent]}
            </p>
            <p className="mt-1 text-2xl font-bold">{a.score}</p>
            <p className="text-xs text-slate-400">
              {a.findings} finding{a.findings === 1 ? "" : "s"}
            </p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "critical", "high", "medium", "low"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSeverityFilter(s)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              severityFilter === s
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                : "border-slate-700 text-slate-300 hover:border-slate-500"
            }`}
          >
            {s === "all" ? `All (${result.findings.length})` : `${s} (${counts[s] ?? 0})`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-center text-sm text-slate-400">
          No findings match this filter — the code under review is clean here.
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((f, i) => (
            <FindingCard key={`${f.ruleId}-${f.file}-${f.line}-${i}`} f={f} />
          ))}
        </div>
      )}
    </section>
  );
}
