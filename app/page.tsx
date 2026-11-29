"use client";

import { useState } from "react";
import ReviewResults from "./components/ReviewResults";
import type { ReviewResult } from "@/lib/engine/types";

type Mode = "pr" | "diff" | "sample";

export default function Home() {
  const [mode, setMode] = useState<Mode>("pr");
  const [prUrl, setPrUrl] = useState("");
  const [diff, setDiff] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setReviewId(null);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, prUrl: prUrl.trim(), diff }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Review failed.");
      setResult(data);
      setReviewId(data.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <section className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Four agents review your PR. <span className="text-emerald-400">You merge with confidence.</span>
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          Paste a GitHub pull request URL or a unified diff. The Security, Correctness,
          Performance and Quality agents analyse the changed lines with AST + pattern
          rules, score the PR and explain every fix — in seconds.
        </p>
        <div className="mx-auto mt-5 flex max-w-xl flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
          {["Security", "Correctness", "Performance", "Quality"].map((a) => (
            <span key={a} className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1">
              {a} Agent
            </span>
          ))}
          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-emerald-300">
            No code leaves this server
          </span>
        </div>
      </section>

      <form onSubmit={run} className="mx-auto mt-8 max-w-3xl rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap gap-2" role="tablist">
          {(
            [
              ["pr", "GitHub PR URL"],
              ["diff", "Paste a diff"],
              ["sample", "Try the sample"],
            ] as [Mode, string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                mode === m ? "bg-emerald-500 text-slate-950" : "border border-slate-700 text-slate-300 hover:border-slate-500"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "pr" && (
          <div className="mt-4">
            <label htmlFor="prUrl" className="text-sm font-medium text-slate-300">
              Pull request URL
            </label>
            <input
              id="prUrl"
              type="url"
              required
              value={prUrl}
              onChange={(e) => setPrUrl(e.target.value)}
              placeholder="https://github.com/owner/repo/pull/123"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm outline-none placeholder:text-slate-600 focus:border-emerald-500"
            />
            <p className="mt-1 text-xs text-slate-500">
              Public pull requests only. The diff and changed files are fetched from the GitHub API.
            </p>
          </div>
        )}

        {mode === "diff" && (
          <div className="mt-4">
            <label htmlFor="diff" className="text-sm font-medium text-slate-300">
              Unified diff (git diff output)
            </label>
            <textarea
              id="diff"
              required
              rows={10}
              value={diff}
              onChange={(e) => setDiff(e.target.value)}
              placeholder={"diff --git a/src/app.ts b/src/app.ts\n+const x = 1;\n..."}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-xs outline-none placeholder:text-slate-600 focus:border-emerald-500"
            />
          </div>
        )}

        {mode === "sample" && (
          <p className="mt-4 rounded-lg border border-slate-800 bg-slate-950 p-3 text-sm text-slate-400">
            Runs the built-in demo: a small Express auth route with real planted issues from
            every agent. No network needed.
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full rounded-lg bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          {loading ? "Agents are reviewing…" : "Run review"}
        </button>
        <p className="mt-2 text-center text-xs text-slate-500">
          Sign in to save reviews to your history.
        </p>
      </form>

      {result && <ReviewResults result={result} reviewId={reviewId} />}

      <section className="mx-auto mt-12 max-w-3xl">
        <h2 className="text-xl font-bold">How it works</h2>
        <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-400">
          <li><span className="font-semibold text-slate-200">1. Parse.</span> The unified diff is parsed into per-file added lines with exact line numbers.</li>
          <li><span className="font-semibold text-slate-200">2. Fetch context.</span> For PR URLs, full file contents are fetched at the PR head so AST rules analyse real code, not fragments.</li>
          <li><span className="font-semibold text-slate-200">3. Four agents.</span> Security, Correctness, Performance and Quality each run their own rule set — AST analysis for JS/TS, pattern rules for Python and other files.</li>
          <li><span className="font-semibold text-slate-200">4. Score &amp; verdict.</span> Findings deduct points by severity (critical −15, high −8, medium −4, low −1). Any critical finding blocks the merge.</li>
        </ol>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Honest AI note: the agents are deterministic rule engines, not an LLM. That is a
          design choice — deterministic checks are precise, reproducible and free to run.
          An LLM provider slot (bring your own key) is planned; nothing here pretends to
          call a model that is not configured.
        </p>
      </section>
    </div>
  );
}
