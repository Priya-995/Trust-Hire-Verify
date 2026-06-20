import Groq from "groq-sdk";
import { logger } from "./logger";

let _client: Groq | null = null;

function getClient(): Groq | null {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  if (!_client) {
    _client = new Groq({ apiKey });
  }
  return _client;
}

export interface RecruiterAuthResult {
  score: number;
  additionalFlags: string[];
  detail: string;
}

export async function analyzeRecruiterAuthenticity(jdText: string): Promise<RecruiterAuthResult> {
  const client = getClient();
  if (!client) {
    logger.warn("GROQ_API_KEY not set — recruiter authenticity scored as neutral");
    return {
      score: 10,
      additionalFlags: [],
      detail: "Couldn't verify recruiter authenticity (API not configured) — scored as neutral",
    };
  }

  try {
    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "user",
          content: `You are a job scam analyst. Analyze this job description for recruiter authenticity.

Return ONLY valid JSON with this exact structure:
{
  "additional_flags": ["phrase or pattern that seems suspicious or unprofessional"],
  "recruiter_authenticity_score": <integer 0-20>
}

Score 0-20 for recruiter authenticity based on: professional tone, specificity of responsibilities, plausibility of claims, presence of company details, logical role requirements. DO NOT score based on salary or domain — only on language quality and professionalism.

Job Description:
${jdText.slice(0, 3000)}`,
        },
      ],
      max_tokens: 300,
      temperature: 0.1,
    });

    const content = response.choices[0]?.message?.content ?? "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in Groq response");

    const parsed = JSON.parse(jsonMatch[0]) as {
      additional_flags?: string[];
      recruiter_authenticity_score?: number;
    };

    const score = Math.max(0, Math.min(20, Math.round(parsed.recruiter_authenticity_score ?? 10)));
    const flags = Array.isArray(parsed.additional_flags) ? parsed.additional_flags.slice(0, 5) : [];

    return {
      score,
      additionalFlags: flags,
      detail: `Recruiter authenticity: ${score}/20`,
    };
  } catch (err) {
    logger.warn({ err }, "Groq recruiter analysis failed — using neutral score");
    return {
      score: 10,
      additionalFlags: [],
      detail: "Couldn't verify recruiter authenticity — scored as neutral",
    };
  }
}

export async function generateJobExplanation(params: {
  trustScore: number;
  verdict: string;
  subScores: Array<{ name: string; score: number; maxScore: number; detail: string }>;
  redFlags: Array<{ label: string; severity: string }>;
  autoHighRisk: boolean;
  additionalFlags: string[];
}): Promise<string> {
  const client = getClient();
  if (!client) {
    const flagSummary = params.redFlags.length > 0
      ? `Red flags detected: ${params.redFlags.map((f) => f.label).join("; ")}. `
      : "No major red flags detected. ";
    const capNote = params.autoHighRisk ? "Score was capped at 15 due to registration fee or security deposit mention. " : "";
    return `${capNote}${flagSummary}Overall trust score is ${params.trustScore}/100 — ${params.verdict.replace("_", " ")}.`;
  }

  try {
    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "user",
          content: `You are a job scam analyst. Write a 2-3 sentence plain-language summary explaining WHY this job listing received this trust score. Reference the actual flags and sub-scores. Do not make up new information. Be direct and informative.

Trust Score: ${params.trustScore}/100 (${params.verdict.replace("_", " ")})
Auto High Risk (registration fee detected): ${params.autoHighRisk}
Sub-scores: ${params.subScores.map((s) => `${s.name}: ${s.score}/${s.maxScore} — ${s.detail}`).join("; ")}
Red flags: ${params.redFlags.length > 0 ? params.redFlags.map((f) => `${f.label} (${f.severity})`).join("; ") : "none"}
Additional AI flags: ${params.additionalFlags.length > 0 ? params.additionalFlags.join("; ") : "none"}

Write 2-3 sentences only, no headers, no bullet points:`,
        },
      ],
      max_tokens: 200,
      temperature: 0.3,
    });

    return response.choices[0]?.message?.content?.trim() ?? "Analysis complete. See sub-scores for details.";
  } catch (err) {
    logger.warn({ err }, "Groq explanation generation failed");
    const flagSummary = params.redFlags.length > 0
      ? `Flags found: ${params.redFlags.map((f) => f.label).join("; ")}.`
      : "No critical red flags found.";
    return `${flagSummary} Score: ${params.trustScore}/100.`;
  }
}

export interface CandidateConsistencyResult {
  consistencyScore: number;
  flags: Array<{ label: string; detail: string }>;
}

export async function analyzeCandidateConsistency(params: {
  resumeText: string;
  githubUsername: string;
  publicRepos: number;
  topLanguages: string[];
  recentActivityCount: number;
  fetchedSuccessfully: boolean;
}): Promise<CandidateConsistencyResult> {
  const client = getClient();
  if (!client) {
    return {
      consistencyScore: 50,
      flags: [{ label: "AI analysis unavailable", detail: "GROQ_API_KEY not configured — consistency scored as neutral" }],
    };
  }

  try {
    const githubSummary = params.fetchedSuccessfully
      ? `GitHub (@${params.githubUsername}): ${params.publicRepos} public repos, top languages: ${params.topLanguages.slice(0, 5).join(", ") || "none"}, ${params.recentActivityCount} recent events`
      : `GitHub data unavailable for @${params.githubUsername}`;

    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "user",
          content: `You are a technical recruiter assistant. Analyze the consistency between this candidate's resume and their GitHub profile.

IMPORTANT: Flag BOTH underselling (resume says beginner but GitHub shows heavy activity) AND overselling (resume claims expert but GitHub shows no activity in that area). Be fair and factual.

${githubSummary}

Resume/Skills Summary:
${params.resumeText.slice(0, 2000)}

Return ONLY valid JSON:
{
  "consistency_score": <integer 0-100>,
  "flags": [
    {"label": "short issue label", "detail": "1-2 sentence explanation"}
  ]
}

If GitHub data is unavailable, score based on resume clarity alone (around 50) and note the limitation.`,
        },
      ],
      max_tokens: 500,
      temperature: 0.2,
    });

    const content = response.choices[0]?.message?.content ?? "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in Groq response");

    const parsed = JSON.parse(jsonMatch[0]) as {
      consistency_score?: number;
      flags?: Array<{ label: string; detail: string }>;
    };

    return {
      consistencyScore: Math.max(0, Math.min(100, Math.round(parsed.consistency_score ?? 50))),
      flags: Array.isArray(parsed.flags) ? parsed.flags.slice(0, 8) : [],
    };
  } catch (err) {
    logger.warn({ err }, "Groq candidate analysis failed");
    return {
      consistencyScore: 50,
      flags: [{ label: "Analysis error", detail: "Couldn't complete AI analysis — please try again" }],
    };
  }
}
