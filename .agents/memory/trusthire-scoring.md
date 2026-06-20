---
name: TrustHire scoring architecture
description: How the 5-factor job scam scoring engine works and where Groq is and isn't used
---

## Rule
Groq contributes exactly two things: `recruiter_authenticity_score` (0–20) and the prose explanation. All other sub-scores are deterministic code — RDAP domain age, salary benchmark table, regex scam patterns, JD readability heuristic.

## Why
The spec explicitly limits AI to judgment-only tasks to keep the scoring auditable and reproducible.

## How to apply
- If adding new sub-scores, keep them deterministic unless there's no rule-based alternative
- Auto-high-risk rule: registration fee / security deposit detection caps total at 15, overrides all other scores
- Groq API key is optional — every AI call has a graceful fallback returning neutral scores
- GITHUB_TOKEN is optional — unauthenticated GitHub API is rate-limited to 60 req/hr
