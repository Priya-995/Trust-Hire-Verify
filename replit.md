# TrustHire

A forensic job-scam verification platform that scores job listings and candidate profiles for authenticity, scam patterns, and risk signals.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/trusthire run dev` — run the frontend (port 20203)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Optional env: `GROQ_API_KEY` — enables AI-powered recruiter authenticity scoring and explanation generation (Llama 3.3 70B via Groq)
- Optional env: `GITHUB_TOKEN` — increases GitHub API rate limits for candidate checks

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind (dark forensic theme, Syne + DM Sans fonts)
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- AI: Groq (llama-3.3-70b-versatile) for recruiter authenticity + candidate consistency

## Where things live

- `lib/api-spec/openapi.yaml` — API contract source of truth
- `lib/db/src/schema/jobChecks.ts` — job_checks table
- `lib/db/src/schema/candidateChecks.ts` — candidate_checks table
- `artifacts/api-server/src/lib/rdap.ts` — WHOIS/RDAP domain age checker
- `artifacts/api-server/src/lib/salaryCheck.ts` — deterministic salary benchmark table
- `artifacts/api-server/src/lib/scamPatterns.ts` — regex scam pattern detection
- `artifacts/api-server/src/lib/jdQuality.ts` — JD readability/specificity heuristic
- `artifacts/api-server/src/lib/groq.ts` — Groq AI integration (recruiter auth + explanation)
- `artifacts/api-server/src/lib/github.ts` — GitHub REST API fetcher
- `artifacts/api-server/src/routes/jobChecks.ts` — /score-job, /job-checks routes
- `artifacts/api-server/src/routes/candidateChecks.ts` — /score-candidate, /candidate-checks routes
- `artifacts/trusthire/src/` — React frontend

## Architecture decisions

- 5-factor scoring: Domain Age (RDAP) + Salary Sanity (benchmark table) + Scam Patterns (regex) + JD Quality (heuristic) + Recruiter Authenticity (Groq) — each capped at 20/100
- Auto-high-risk special rule: registration fee / security deposit detection caps total score at 15 regardless of other scores
- Groq is used for exactly 2 things: recruiter_authenticity_score (the only AI sub-score) and the prose explanation paragraph. All other scoring is deterministic code.
- All external API failures (RDAP, GitHub, Groq) fail gracefully with neutral scores — never crashes
- Self-declaration is stored as metadata and shown as an amber badge — never counted in the trust score

## Product

- `/job-check` — paste a job URL or description, get a 0-100 trust score with 5 sub-score bars, red flags, and an AI-written explanation
- `/candidate-check` — enter a GitHub username + resume, get a consistency score with live GitHub stats and flag breakdown
- `/history` — tabbed view of all past job and candidate checks
- Both checks saved to Postgres for history/audit

## User preferences

- App must be fully responsive (mobile, tablet, desktop)

## Gotchas

- Always re-run codegen after changing `lib/api-spec/openapi.yaml`
- GROQ_API_KEY is optional — all AI steps have graceful fallbacks with neutral scores
- GITHUB_TOKEN is optional — unauthenticated GitHub API has 60 req/hr rate limit
- The salary benchmark table covers Indian job market (INR); city tier detection affects expected ranges
