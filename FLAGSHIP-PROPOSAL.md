# Flagship Project Mission — Research, Evaluation & Proposal

**For:** Shruti Yadav (IIIT Kota, B.Tech ECE 2027) · **Date:** 29 Nov 2026
**Status:** ✅ Chosen + built + tested (see `reviewpilot/`). Awaiting push + deploy.
**Authorisation:** Shruti overrode the proposal checkpoint 29 Nov 12:46 IST —
"idea tm better choose krskti... 3 bje tak deploy hojae, push hojae."

---

## Phase 1 — Profile analysis

**Strongest skills:** React / Next.js / TypeScript (TickYourList: 10+ React
screens, Redux Toolkit + Saga), Node + Express + Flask backends (Edusaint:
5+ Flask endpoints, MySQL indexing, −30% latency), Prisma + MySQL, JWT auth,
REST API design, scikit-learn / Random Forest (AgriSense: 10 models), face
recognition (Smart Attendance), Docker + Render/Netlify deploys.
**887 LeetCode solved** — strong algorithms/CS fundamentals.

**What a flagship must add (new dimension, not a repeat):**
- Not another CRUD app, not another dashboard, not another ML demo.
- New: **developer tools / DevEx**, **static analysis / ASTs**,
  **multi-agent orchestration**, **GitHub platform integration**,
  **deterministic scoring engines** — none of these appear in AgriSense,
  Smart Attendance or Trelloban, and all are directly interviewable
  (system design + algorithms + backend depth).

## Phase 2 — GitHub research (29 Nov 2026, verified live)

Trending / high-signal references studied (not cloned):

- **Alibaba Open Code Review** (`alibaba/open-code-review`) — ~50k stars,
  #1–2 trending Nov 2026. Deterministic pipeline + LLM judgement; benchmark
  shows higher precision than Claude Code at ~1/9 the tokens. Proves the
  deterministic-first design is credible, not a shortcut.
- **PR-Agent** (`qodo-ai/pr-agent`, ex-Qodo) — MIT, ~16k stars; `/review`
  `/improve` on 5 git platforms. Shows the PR-review product shape.
- **mara-werils/ai-code-reviewer** — MIT, GitHub Action, bring-your-own-model.
- **CodeLens** (`blong8334/codelens`) — Apache-2.0, Tree-sitter call graphs,
  PR review queue. Shows call-graph context as a differentiator.
- **CrewAI / LangGraph / Mastra** — multi-agent orchestration is the defining
  2026 pattern (CrewAI ~61k, LangGraph ~45k, Mastra ~30k stars).
- **thedotmack/claude-mem** — 115k stars; agent memory is the hottest
  agent-infra idea of Nov 2026.
- **pingdotgg/t3code** — 83k stars; agent control surfaces.
- **n8n (206k) / Dify (161k) / Langflow (155k)** — visual agent + workflow
  platforms; the "build agents visually" market is saturated — a focused
  single-purpose tool stands out more than another n8n clone.
- **yjs/yjs + DocFlow/Skrivle pattern** — CRDT real-time collaboration is
  impressive but needs two live users to demo and is a known portfolio trope.
- **Career Wave / IntelliPrep** (student portfolios) — AI ATS scoring and AI
  study suites are common in 2026 fresher portfolios; less differentiated.

**Market gap found:** every popular reviewer is either a paid SaaS
($19–24/dev/mo: CodeRabbit, Codex, Copilot) or a CLI/GitHub Action with no
usable web product. No focused, free, **web-based** multi-agent reviewer with
a live demo exists for individual developers. That is the opening.

## Phase 3 — 10 ideas evaluated

Criteria (weights): Technical depth 20 · Originality 20 · Real-world
usefulness 15 · Recruiter appeal 15 · Resume relevance 10 · Scalability 10 ·
Demonstrability 10. Total /100.

| # | Idea | Depth | Orig. | Useful | Recr. | Resume | Scale | Demo | **Total** |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **ReviewPilot — multi-agent PR code reviewer** | 18 | 19 | 14 | 14 | 9 | 8 | 10 | **92** |
| 2 | FlowForge — visual workflow automation (n8n-lite) with DAG execution engine | 18 | 16 | 14 | 13 | 9 | 9 | 8 | 87 |
| 3 | CollabCanvas — real-time collaborative whiteboard (Yjs CRDT + presence) | 17 | 15 | 12 | 13 | 8 | 7 | 9 | 81 |
| 4 | RepoHealth — GitHub repo health & dependency analyser dashboard | 15 | 14 | 13 | 13 | 9 | 8 | 9 | 81 |
| 5 | HireLens — ATS resume evaluator with skill-gap analysis | 14 | 13 | 14 | 14 | 9 | 7 | 9 | 80 |
| 6 | MemVault — agent memory service (semantic memory for coding agents) | 16 | 17 | 11 | 12 | 8 | 8 | 7 | 79 |
| 7 | InterviewPilot — mock-interview platform with structured feedback | 13 | 12 | 13 | 13 | 8 | 6 | 9 | 74 |
| 8 | PulseBoard — uptime / incident monitoring with alerting | 14 | 11 | 12 | 12 | 8 | 9 | 8 | 74 |
| 9 | StudySage — AI study planner with spaced repetition | 12 | 11 | 13 | 11 | 8 | 6 | 9 | 70 |
| 10 | DocuChat — document Q&A | 13 | 10 | 12 | 10 | 5 | 7 | 8 | 65 |

**DocuChat rejected regardless of score:** it needs RAG/vector-DB, which
Shruti has explicitly excluded from her claimed skills.

**Top 3 alternates (if she prefers one):** FlowForge (87), CollabCanvas (81),
RepoHealth (81).

### Why ReviewPilot won

- **Trendiest real problem:** AI code review is the #1 trending dev-tool
  category of Nov 2026; every engineering team recognises the pain and the
  price tag ($19–24/dev/mo).
- **Deepest engineering in her stack:** unified-diff parsing, AST analysis,
  multi-agent orchestration, GitHub REST integration, scoring engine, JWT
  auth, Prisma/MySQL — all interviewable, none of it faked.
- **New dimension:** static analysis, ASTs, agent systems and GitHub
  platform work appear nowhere in her current three projects.
- **Demonstrable in 30 seconds:** paste any public PR URL (or one click on
  the sample) → live scored review. A recruiter can test it without signing up.
- **Honest AI:** deterministic agents are a documented, benchmark-backed
  design (Alibaba's paper), not a fake "AI" wrapper. No LLM key is needed,
  so the demo works on free hosting with ₹0 running cost.

## Proposal — ReviewPilot (the build in `reviewpilot/`)

- **Name:** ReviewPilot · **Repo:** `yadavshruti6/reviewpilot`
- **Tagline:** "Four agents review your PR. You merge with confidence."
- **Problem:** PR review is slow, inconsistent and expensive; existing AI
  reviewers are paid SaaS or CLIs with no usable web demo.
- **Solution:** a web app where 4 specialist agents (Security,
  Correctness, Performance, Quality) analyse a PR diff with AST + pattern
  rules, score it 0–100 and explain every fix with file + line + code.
- **Target users:** individual developers, students, small teams, open-source
  maintainers — anyone who wants a second pair of eyes before merging.
- **Unique features:** (1) per-agent scores, not one opaque number;
  (2) AST analysis on full file contents at the PR head, findings only on
  added lines; (3) one-click demo with a planted-bug sample (no sign-up, no
  network); (4) deterministic + explainable — every deduction is traceable
  to a rule; (5) saved review history with shareable links.
- **Stack:** Next.js 14 + React 18 + TypeScript + Tailwind (frontend + API
  routes in one service), `@babel/parser` (AST), Prisma 5 + MySQL (TiDB),
  JWT + bcrypt auth, Zod validation, Vitest.
- **Architecture:** `lib/engine/` — pure-TypeScript engine (diffParser →
  github → rules → scoring → orchestrator), framework-free so it is unit
  testable without HTTP; `app/api/` — thin REST layer; `app/` — pages.
- **Database:** User / Review / Finding (see `prisma/schema.prisma`).
  Production MySQL, local SQLite (same models, `schema.local.prisma`).
- **API:** POST /api/review, GET /api/review/[id], GET /api/history,
  POST /api/auth/{register,login,logout}, GET /api/auth/me, GET /api/health.
- **AI/ML component:** deterministic multi-agent rule engines (30 rules);
  LLM provider slot planned (bring your own key) — explicitly NOT claimed
  as calling a model today.
- **Deployment (₹0):** single Render Free web service (Next.js full-stack)
  + TiDB Cloud Starter database `reviewpilot`. No paid service anywhere.
- **Why it stands out:** it is a real developer tool solving a real priced
  problem, built with the exact stack in her resume, demonstrable in 30
  seconds, and every claim in its README is backed by running code and tests.

## Build + test evidence (29 Nov 2026, local)

- `npx tsc --noEmit` — clean, 0 errors.
- `npm run build` — clean, 14 routes (9 pages + API routes).
- `npm test` — **14/14 pass** (diff parser 6, engine 6, auth 2).
- Live server tests: `/api/health` → `{"status":"ok","database":"connected"}`;
  sample review → score 9/100, Request changes, 16 findings (all 4 agents);
  register → login → save review → history (1) → detail API + page 200.
- **Real GitHub PR end-to-end:** `facebook/react#1` → score 86/100,
  Approve, 21 files reviewed — the full GitHub path works live.
- Two real bugs found and fixed during testing: (1) AST walker never
  decremented loop depth (false-positive PER003 after loops); (2) SEC001
  false positive on SQL text containing `password = '...'` (now excluded
  when the line is a SQL query call).

## Resume-ready description (based only on implemented features)

> **ReviewPilot — Multi-Agent AI Code Review for GitHub PRs** (Next.js,
> TypeScript, Prisma, MySQL) — Built a web platform where four specialist
> agents (Security, Correctness, Performance, Quality) analyse pull request
> diffs with AST parsing and 30 deterministic rules, score PRs 0–100 and
> suggest line-level fixes. Integrated the GitHub REST API to fetch PR diffs
> and file contents; added JWT auth and saved review history. Verified with
> 14 automated tests and a live review of a real public PR.

## What is still needed (for the parent agent / browser tasks)

1. **Create the repo** `yadavshruti6/reviewpilot` (public, MIT) and push
   `~/workspace/flagship-project/reviewpilot/` (see file tree in the report).
2. **TiDB:** create database `reviewpilot` in the existing TiDB cluster
   (same account as Trelloban).
3. **Render:** create a Free web service from the repo; build command
   `npm install && npx prisma generate && npx prisma db push && npm run build`;
   start `npm start`; env vars `DATABASE_URL` (TiDB, database `reviewpilot`),
   `JWT_SECRET` (long random string), optional `GITHUB_TOKEN`.
4. **Verify live:** `/api/health` → connected; sample review → 9/100;
   a real PR review; register/login/history flow; mobile rendering.
5. **README:** replace the "Live demo" placeholder with the Render URL;
   set the repo About website to the same URL.
