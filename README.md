# ReviewPilot — Multi-Agent AI Code Review for GitHub Pull Requests

Four specialist agents review your pull request, score it, and explain every fix — in seconds.

**Live demo:** https://reviewpilot-j8fn.onrender.com (Render free tier — first load can take ~20 s while it wakes up)

![Screenshot](docs/screenshots/reviewpilot-screenshot.png)

## What it does

Paste a GitHub pull request URL (or a unified diff) and ReviewPilot runs four specialist agents over the changed lines:

| Agent | What it checks |
|---|---|
| **Security Agent** | Hardcoded secrets, `eval()`, SQL injection, XSS (`innerHTML`), shell injection, weak crypto (MD5/SHA-1), plain-`http` requests, credentials in logs |
| **Correctness Agent** | Loose equality, `console.log` leftovers, empty `catch`, floating promises, unreachable code, bare `except:` / mutable defaults (Python), `useEffect` without deps |
| **Performance Agent** | `await` in loops, N+1 database queries, `JSON.parse` in loops, un-awaited async `.map()`, catastrophic regex (ReDoS), sync filesystem calls |
| **Quality Agent** | Long functions, deep nesting, cyclomatic complexity, copy-paste duplication, TODO markers, magic numbers, too many parameters, hardcoded localhost URLs |

Each finding carries a severity (**critical −15, high −8, medium −4, low −1**), a file + line, the offending code, and a concrete fix. The PR gets a **0–100 score** and a verdict — **Approve / Comment / Request changes** (any critical finding blocks the merge). Results can be saved to your account history.

### Honest AI note

The agents are **deterministic rule engines** (AST analysis + pattern rules), not an LLM. That is a deliberate design choice — deterministic checks are precise, reproducible and free to run. An LLM provider slot (bring your own key) is planned. Nothing here pretends to call a model that is not configured.

## How it works

1. **Parse.** The unified diff is parsed into per-file added lines with exact new-file line numbers (`lib/engine/diffParser.ts`).
2. **Fetch context.** For PR URLs, full file contents are fetched at the PR head via the public GitHub REST API, so AST rules analyse real code, not fragments. Public PRs need no token (60 req/hour); `GITHUB_TOKEN` raises it to 5,000/hour.
3. **Four agents.** JS/TS files get full AST analysis with `@babel/parser`; Python and other files get pattern rules. Findings are reported **only on lines the PR actually added**.
4. **Score & verdict.** `lib/engine/scoring.ts` — deterministic, explainable.

## Tech stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Backend:** Next.js API routes (REST), Zod validation, JWT auth in httpOnly cookies, bcrypt password hashing
- **Analysis engine:** TypeScript + `@babel/parser` (AST), custom diff parser
- **Database:** Prisma ORM — MySQL (TiDB Cloud Starter) in production, SQLite for local development
- **Tests:** Vitest

## Try it (no sign-up)

1. Open the app and click **Try the sample** — a small Express auth route with real planted bugs from every agent. Expected result: **score 9/100, Request changes, 16 findings**.
2. Or paste any public PR URL.

## Run locally

```bash
npm install
# Local database (SQLite) — no cloud account needed:
cp .env.example .env.local        # then set DATABASE_URL=<redacted>
npm run db:generate:local
npm run db:push:local
npm run dev                        # http://localhost:3000
```

## Tests

```bash
npm test   # 14 tests, Vitest — diff parser, every rule family, scoring and auth (14/14 pass, verified 30 Nov 2026)
```

## Production deployment

Single Next.js service (frontend + API in one deployment) + TiDB MySQL. Environment variables (set in the hosting dashboard, never commit them): `DATABASE_URL`, `JWT_SECRET`, `GITHUB_TOKEN` (optional).

## API

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/review` | `{ mode: "pr" \| "diff" \| "sample", prUrl?, diff? }` → review result (saved when signed in) |
| `GET` | `/api/review/[id]` | Saved review + findings |
| `GET` | `/api/history` | Signed-in user's reviews (auth required) |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in |

## Author

Built by **Shruti Yadav** — B.Tech ECE, IIIT Kota (Class of 2027). [GitHub](https://github.com/yadavshruti6) · [LinkedIn](https://www.linkedin.com/in/shruti-yadav-57108a2a3/)
