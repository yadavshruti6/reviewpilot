# ReviewPilot — Multi-Agent AI Code Review for GitHub Pull Requests

> Four specialist agents review your pull request, score it, and explain every fix — in seconds.

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748)](https://www.prisma.io/)

**Live demo:** _(URL added after deployment — see Deployment)_

## What it does

Paste a GitHub pull request URL (or a unified diff) and ReviewPilot runs four
specialist agents over the changed lines:

| Agent | What it checks |
|---|---|
| **Security Agent** | Hardcoded secrets, `eval()`, SQL injection, XSS (`innerHTML`), shell injection, weak crypto (MD5/SHA-1), plain-`http` requests, credentials in logs |
| **Correctness Agent** | Loose equality, `console.log` leftovers, empty `catch`, floating promises, unreachable code, bare `except:` / mutable defaults (Python), `useEffect` without deps, assignment in conditions |
| **Performance Agent** | `await` in loops, N+1 database queries, `JSON.parse` in loops, un-awaited async `.map()`, catastrophic regex (ReDoS), sync filesystem calls |
| **Quality Agent** | Long functions, deep nesting, cyclomatic complexity, copy-paste duplication, TODO markers, magic numbers, too many parameters, hardcoded localhost URLs |

Each finding carries a severity (**critical −15, high −8, medium −4, low −1**),
a file + line, the offending code, and a concrete fix. The PR gets a **0–100
score** and a verdict — **Approve / Comment / Request changes** (any critical
finding blocks the merge). Results can be saved to your account history.

## Why this exists

AI code review is the fastest-growing developer-tools category of 2026
(Alibaba's Open Code Review, CodeRabbit, Codex reviews), and teams pay
$19–24 per developer per month for it. ReviewPilot shows the same idea can be
built as a precise, reproducible, **deterministic** system: Alibaba's own
benchmark found deterministic pipelines beat pure-LLM review on precision at
roughly one ninth of the token cost.

### Honest AI note

The agents are **deterministic rule engines** (AST analysis + pattern rules),
not an LLM. That is a deliberate design choice — deterministic checks are
precise, reproducible and free to run. An LLM provider slot (bring your own
key) is planned. Nothing here pretends to call a model that is not configured.

## How it works

1. **Parse.** The unified diff is parsed into per-file added lines with exact
   new-file line numbers (`lib/engine/diffParser.ts`).
2. **Fetch context.** For PR URLs, full file contents are fetched at the PR
   head via the public GitHub REST API, so AST rules analyse real code, not
   fragments (`lib/engine/github.ts`). Public PRs need no token (60 req/hour);
   `GITHUB_TOKEN` raises it to 5,000/hour.
3. **Four agents.** JS/TS files get full AST analysis with `@babel/parser`
   (single-pass walker tracking loops, functions, complexity and nesting);
   Python and other files get pattern rules. Findings are reported **only on
   lines the PR actually added** (`lib/engine/rules.ts`).
4. **Score & verdict.** `lib/engine/scoring.ts` — deterministic, explainable.

## Tech stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS —
  responsive on mobile, tablet and desktop
- **Backend:** Next.js API routes (REST), Zod validation, JWT auth in
  httpOnly cookies, bcrypt password hashing
- **Analysis engine:** TypeScript + `@babel/parser` (AST), custom diff parser
- **Database:** Prisma ORM — MySQL (TiDB Cloud Starter) in production,
  SQLite for local development
- **Tests:** Vitest — 14 tests covering the diff parser, every rule family,
  scoring and auth

## Try it (no sign-up)

1. Open the app and click **Try the sample** — a small Express auth route
   with real planted bugs from every agent. Expected result: **score 9/100,
   Request changes, 16 findings**.
2. Or paste any public PR URL, e.g. `https://github.com/facebook/react/pull/1`.

## Run locally

```bash
npm install
# Local database (SQLite) — no cloud account needed:
cp .env.example .env.local        # then set DATABASE_URL="file:./dev.db"
npm run db:generate:local
npm run db:push:local
npm run dev                        # http://localhost:3000
```

Run the tests:

```bash
npm test                           # 14 tests, Vitest
```

## Production deployment

Single Next.js service (frontend + API in one deployment) + TiDB MySQL.

```bash
npm install
npx prisma generate                # MySQL client (prisma/schema.prisma)
npx prisma db push                 # create tables in the `reviewpilot` database
npm run build
npm start
```

Environment variables (set in the hosting dashboard, never commit them):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | MySQL connection string, e.g. `mysql://USER:PASSWORD@HOST:4000/reviewpilot?sslaccept=strict` |
| `JWT_SECRET` | Long random string for auth cookies |
| `GITHUB_TOKEN` | Optional — raises the GitHub API limit to 5,000 req/hour |

Free-tier hosting that fits: **Render (Free)** for the app + **TiDB Cloud
Starter** for MySQL. No paid service is required.

## API

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/review` | `{ mode: "pr" \| "diff" \| "sample", prUrl?, diff? }` → review result (saved when signed in) |
| `GET` | `/api/review/[id]` | Saved review + findings |
| `GET` | `/api/history` | Signed-in user's reviews (auth required) |
| `POST` | `/api/auth/register` | `{ name, email, password }` → sets auth cookie |
| `POST` | `/api/auth/login` | `{ email, password }` → sets auth cookie |
| `POST` | `/api/auth/logout` | Clears the auth cookie |
| `GET` | `/api/auth/me` | Current user or 401 |
| `GET` | `/api/health` | `{ status, database, time }` |

## Project structure

```
reviewpilot/
├── app/                    # Next.js App Router — pages + API routes
│   ├── api/review/         # POST review, GET review by id
│   ├── api/history/        # GET saved reviews
│   ├── api/auth/           # register / login / logout / me
│   ├── api/health/         # liveness + DB check
│   ├── components/         # NavUser, ReviewResults (score ring, filters)
│   ├── review/[id]/        # Saved review detail page
│   ├── history/ login/ register/
│   └── page.tsx            # Landing + review console
├── lib/
│   ├── engine/             # The review engine (framework-free TypeScript)
│   │   ├── diffParser.ts   # Unified-diff + PR-URL parsing
│   │   ├── github.ts       # GitHub REST client (diff + file contents)
│   │   ├── rules.ts        # 30 rules across 4 agents (AST + patterns)
│   │   ├── scoring.ts      # Score + verdict
│   │   ├── sampleDiff.ts   # Built-in demo diff with planted bugs
│   │   └── index.ts        # Pipeline orchestrator
│   ├── auth.ts             # bcrypt + JWT + cookie helpers
│   └── db.ts               # Prisma client singleton
├── prisma/
│   ├── schema.prisma       # Production schema (MySQL / TiDB)
│   └── schema.local.prisma # Local schema (SQLite, same models)
└── tests/                  # Vitest — diffParser, engine, auth
```

## Database schema

- **User** — id, name, email (unique), password (bcrypt hash), createdAt
- **Review** — id, userId (nullable — anonymous reviews are not saved),
  prTitle, prAuthor, prUrl, repo, score, verdict, summary, filesCount,
  linesAdded, durationMs, createdAt
- **Finding** — id, reviewId, ruleId, agent, severity, file, line, message,
  suggestion, code

## Limitations & future scope

- AST analysis covers JavaScript/TypeScript; Python and other languages use
  pattern rules only (full Python AST via a Python service is a planned
  addition).
- PR review is limited to 20 changed files per PR on the unauthenticated
  GitHub limit; a token removes the practical cap.
- No LLM provider yet — the engine is deterministic by design; a
  bring-your-own-key LLM layer is the next milestone (it will add semantic
  review on top of, never instead of, the deterministic rules).
- Findings are only reported on added lines, so pre-existing issues in a file
  are not flagged.

## Security

- Passwords are bcrypt-hashed; JWTs live in httpOnly, SameSite cookies.
- No code is sent to any third-party AI service — analysis runs on this server.
- The GitHub client only **reads** public PR data; it never writes to GitHub.
- No secrets are committed; see `.env.example` for the required variables.

## License

MIT — see [LICENSE](LICENSE).

---

Built by [Shruti Yadav](https://github.com/yadavshruti6) — B.Tech ECE, IIIT Kota
(2027). Original implementation; third-party libraries are used under their
own licences (see `package.json`).
