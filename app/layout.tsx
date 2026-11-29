import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import NavUser from "./components/NavUser";

export const metadata: Metadata = {
  title: "ReviewPilot — Multi-Agent AI Code Review for GitHub PRs",
  description:
    "Four specialist agents (Security, Correctness, Performance, Quality) review your pull request diff, score it and suggest fixes — in seconds.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 font-mono text-lg font-bold text-slate-950">
                R
              </span>
              <span className="text-lg font-bold tracking-tight">
                Review<span className="text-emerald-400">Pilot</span>
              </span>
            </Link>
            <nav className="flex items-center gap-1 sm:gap-3">
              <Link
                href="/"
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                Review
              </Link>
              <Link
                href="/history"
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                History
              </Link>
              <NavUser />
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
          ReviewPilot — deterministic multi-agent code review. No code is sent to any
          third-party AI service; analysis runs on this server.
        </footer>
      </body>
    </html>
  );
}
