# TrustHire

A job-scam verification platform that scores job listings and candidate profiles using real, verifiable data — not vibes, not guesswork.

**Live demo:** https://trust-hire-verify--priyaps9899.replit.app


---

## The Problem

Job seekers — especially students and freshers — have no fast way to tell a real job from a scam, a ghost listing, or an inflated salary trap. Existing platforms show "match %" scores with no explanation of *why*, and recruiters have no fast way to gauge whether a candidate's resume claims actually hold up.

TrustHire fixes both sides with one rule: **every score must be explainable, and every sub-score must come from a real signal — not an AI guess.**

---

## What's Built (Hackathon MVP — fully live, real APIs)

### 1. Job Verification Engine — `/job-check`
Paste a job URL or full JD. Get back a Trust Score (0–100) built from 5 real, auditable factors:

| Factor | Source | Weight |
|---|---|---|
| Domain age | Real RDAP/WHOIS lookup | 20 |
| Salary sanity | Hardcoded benchmark table vs. role + city tier | 20 |
| Scam pattern detection | Deterministic regex (fees, "guaranteed income," WhatsApp-only contact, etc.) | 20 |
| JD quality | String-analysis heuristic (length, specificity, buzzword density) | 20 |
| Recruiter authenticity | Groq (llama-3.3-70b-versatile) — the **only** judgment-based sub-score | 20 |

If a registration fee / security deposit / training charge is detected, the listing is auto-capped at 15/100 regardless of every other score — no exceptions.

A final Groq call writes a 2–3 sentence plain-language explanation referencing the actual flags found. Groq explains the score; it never invents the number.

### 2. Candidate Verification — `/candidate-check`
Enter a GitHub username + resume/skills summary. The backend pulls **real** GitHub stats (public repos, languages used, recent activity via the GitHub REST API) and sends them alongside the resume text to Groq, which flags mismatches in both directions — oversold claims *and* underselling.

### 3. Match & Gap Analysis
Paste a target JD alongside a candidate profile. The match percentage is **computed in code** (skill overlap between JD requirements, GitHub-derived skills, and resume text) — Groq only explains *why* skills are missing, it doesn't invent the percentage. Output: covered skills, gap skills, and a plain-language explanation of what's missing and why it matters.

### 4. Verified Jobs Board
Any job that clears a Trust Score of **70+** can be published to a public board with a shareable slug URL (`/job/:slug`), the full score breakdown, and an Apply Now link. Nothing below 70 is ever publishable.

### 5. Check My Fit
One click from any verified job listing — runs the same Match & Gap engine with that job's JD pre-filled, so a student instantly sees their match % and skill gaps for that specific role.

### Honest by design
- Company self-declaration (founding year, MCA-registered checkbox, LinkedIn) is shown as a separate amber "self-declared — not independently verified" badge. It is **never** counted in the Trust Score.
- If WHOIS or GitHub times out, the UI shows "Couldn't verify [signal] — scored as neutral" instead of crashing or faking a number.

---

## Tech Stack

- **Frontend:** React + Vite + TypeScript + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** PostgreSQL (Replit-managed)
- **AI:** Groq API (`llama-3.3-70b-versatile`) — used only for judgment-based sub-scores and plain-language explanations, never for the deterministic parts of the score
- **External APIs:** RDAP/WHOIS (domain age), GitHub REST API (candidate stats)
- **Theme:** "Forensic Trust" — near-black background, strict semantic color coding (green = trusted, amber = caution, red = high risk)

---

## Design Principle: Code Decides, AI Explains

This is the core architectural rule of TrustHire and the reason scores can be trusted:

- **Deterministic factors** (domain age, salary benchmark, scam regex, skill overlap %) are computed in plain code from real data sources.
- **Groq is used only** where judgment is genuinely required (recruiter tone/authenticity, resume-vs-GitHub consistency) — and even then, it's capped, transparent, and clearly labeled.
- **Groq never decides the final number.** It writes the explanation referencing the actual sub-scores and flags already computed.

This means every score on TrustHire can be traced back to a real, checkable fact.

---

## Database Tables

- `job_checks` — every job submission + full result JSON, including self-declared recruiter metadata
- `candidate_checks` — every candidate submission + GitHub stats + consistency score/flags + optional match_result JSON
- `verified_jobs` — published listings that cleared the 70+ threshold (slug, score, breakdown, apply link)
- `fit_checks` — history of "Check My Fit" runs against verified listings

---

## Roadmap (Post-Hackathon)

| Phase | Timeline | Focus |
|---|---|---|
| Phase 1 — MVP | Hackathon (shipped) | Job verification, candidate verification, match & gap, verified jobs board, check my fit |
| Phase 2 — Launch | Month 1–3 | Production deploy, ghost job language model, MCA + WHOIS company verification, college pilot programs |
| Phase 3 — Two-Sided | Month 4–6 | Recruiter talent-pool dashboard, expanded candidate trust signals |

---

## Running Locally

### 1. Clone the Repository

```bash
git clone https://github.com/Priya-995/Trust-Hire-Verify.git
cd Trust-Hire-Verify
```

### 2. Install Dependencies

```bash
pnpm install
```

---

## Environment Variables

Create a `.env` file inside:

```text
artifacts/api-server/
```

You can copy the contents from `.env.example` and replace the values with your own:

```env
GROQ_API_KEY=your_groq_key          # Get a free API key from console.groq.com
GITHUB_TOKEN=optional               # Optional, increases GitHub API rate limits
DATABASE_URL=your_postgres_url      # Neon, Supabase, or local PostgreSQL
PORT=3000
```

---

## Running the Application

Open **two terminals**.

### Terminal 1 — Backend

```bash
cd artifacts/api-server
pnpm run build
pnpm run start
```

### Terminal 2 — Frontend

```bash
cd artifacts/trusthire
pnpm run dev
```

---

## Live Demo

For the fastest evaluation without any setup, visit:

🔗 **https://trust-hire-verify--priyaps9899.replit.app**
