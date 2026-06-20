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

const TECH_SKILLS = [
  "javascript", "typescript", "python", "java", "c++", "c#", "go", "rust", "ruby", "php", "swift", "kotlin",
  "react", "vue", "angular", "node.js", "nodejs", "express", "django", "flask", "spring", "laravel",
  "sql", "mysql", "postgresql", "postgres", "mongodb", "redis", "sqlite", "oracle",
  "aws", "azure", "gcp", "docker", "kubernetes", "terraform", "ci/cd", "jenkins", "github actions",
  "git", "linux", "bash", "shell scripting", "rest api", "graphql", "html", "css",
  "machine learning", "deep learning", "tensorflow", "pytorch", "pandas", "numpy", "scikit-learn",
  "data analysis", "data science", "excel", "tableau", "power bi",
  "figma", "photoshop", "illustrator", "ui/ux", "user research",
  "project management", "agile", "scrum", "jira", "communication",
  "android", "ios", "react native", "flutter", "firebase",
];

export function extractSkillsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  return TECH_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()));
}

export interface FitCheckResult {
  matchPercent: number;
  coveredSkills: string[];
  gapSkills: string[];
  gapExplanation: string;
}

export async function analyzeFit(params: {
  jdText: string;
  resumeText: string;
  githubUsername: string;
  githubLanguages: string[];
}): Promise<FitCheckResult> {
  const jdSkills = extractSkillsFromText(params.jdText);
  const resumeSkills = extractSkillsFromText(params.resumeText);
  const githubSkills = params.githubLanguages.map((l) => l.toLowerCase());

  const candidateSkillSet = new Set([...resumeSkills, ...githubSkills]);
  const covered = jdSkills.filter((s) => candidateSkillSet.has(s.toLowerCase()));
  const gaps = jdSkills.filter((s) => !candidateSkillSet.has(s.toLowerCase()));

  const matchPercent = jdSkills.length === 0
    ? 50
    : Math.round((covered.length / jdSkills.length) * 100);

  const client = getClient();
  if (!client) {
    return {
      matchPercent,
      coveredSkills: covered,
      gapSkills: gaps,
      gapExplanation: `Based on skill matching: ${covered.length} of ${jdSkills.length} required skills detected. ${gaps.length > 0 ? `Gap areas: ${gaps.join(", ")}.` : "No major skill gaps detected."}`,
    };
  }

  try {
    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "user",
          content: `You are a technical recruiter. Analyze how well this candidate matches this job and explain the match quality.

Job requires these skills (extracted): ${jdSkills.length > 0 ? jdSkills.join(", ") : "generic skills"}
Candidate covers: ${covered.length > 0 ? covered.join(", ") : "none from JD list"}
Gaps to close: ${gaps.length > 0 ? gaps.join(", ") : "none identified"}
GitHub languages: ${params.githubLanguages.join(", ") || "none"}
Pre-computed match: ${matchPercent}%

Resume summary:
${params.resumeText.slice(0, 1000)}

Write 2-3 sentences explaining: how strong the match is, what gaps matter most, and if any gap can be closed quickly. Be direct and specific. No headers or bullet points — plain text only.`,
        },
      ],
      max_tokens: 200,
      temperature: 0.3,
    });

    const explanation = response.choices[0]?.message?.content?.trim()
      ?? `${matchPercent}% skill overlap detected. ${gaps.length > 0 ? `Key gaps: ${gaps.slice(0, 3).join(", ")}.` : "Good alignment with job requirements."}`;

    return { matchPercent, coveredSkills: covered, gapSkills: gaps, gapExplanation: explanation };
  } catch (err) {
    logger.warn({ err }, "Groq fit-check analysis failed");
    return {
      matchPercent,
      coveredSkills: covered,
      gapSkills: gaps,
      gapExplanation: `${matchPercent}% match based on skill overlap. ${gaps.length > 0 ? `Gaps to close: ${gaps.join(", ")}.` : "Skills align well with job requirements."}`,
    };
  }
}
