import { Router, type IRouter } from "express";
import { db, jobChecksTable, candidateChecksTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { checkDomain } from "../lib/rdap";
import { checkSalary } from "../lib/salaryCheck";
import { checkScamPatterns } from "../lib/scamPatterns";
import { checkJDQuality } from "../lib/jdQuality";
import { analyzeRecruiterAuthenticity, generateJobExplanation } from "../lib/groq";
import {
  ScoreJobBody,
  ListJobChecksQueryParams,
  GetJobCheckParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/score-job", async (req, res): Promise<void> => {
  const parsed = ScoreJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { text, selfDeclaration } = parsed.data;
  req.log.info({ textLength: text.length }, "Scoring job posting");

  // Run independent checks in parallel
  const [domainResult, salaryResult, scamResult, jdQualityResult, recruiterResult] =
    await Promise.all([
      checkDomain(text),
      Promise.resolve(checkSalary(text)),
      Promise.resolve(checkScamPatterns(text)),
      Promise.resolve(checkJDQuality(text)),
      analyzeRecruiterAuthenticity(text),
    ]);

  const subScores = [
    {
      name: "Domain Age",
      score: domainResult.score,
      maxScore: 20,
      detail: domainResult.detail,
    },
    {
      name: "Salary Sanity",
      score: salaryResult.score,
      maxScore: 20,
      detail: salaryResult.detail,
    },
    {
      name: "Scam Patterns",
      score: scamResult.score,
      maxScore: 20,
      detail: scamResult.flags.length === 0
        ? "No scam patterns detected"
        : `${scamResult.flags.length} pattern(s) detected`,
    },
    {
      name: "JD Quality",
      score: jdQualityResult.score,
      maxScore: 20,
      detail: jdQualityResult.detail,
    },
    {
      name: "Recruiter Authenticity",
      score: recruiterResult.score,
      maxScore: 20,
      detail: recruiterResult.detail,
    },
  ];

  const rawTotal = subScores.reduce((acc, s) => acc + s.score, 0);
  const trustScore = scamResult.autoHighRisk ? Math.min(15, rawTotal) : Math.min(100, rawTotal);

  let verdict: "trusted" | "caution" | "high_risk";
  if (trustScore >= 70) verdict = "trusted";
  else if (trustScore >= 40) verdict = "caution";
  else verdict = "high_risk";

  // Merge scam flags + salary inflation flag + AI flags into redFlags
  const redFlags: Array<{ label: string; severity: "low" | "medium" | "high" | "critical" }> = [
    ...scamResult.flags,
  ];
  if (salaryResult.inflationSignal) {
    redFlags.push({ label: "Salary inflation signal — stated pay is 3x+ above market benchmark", severity: "high" });
  }
  for (const aiFlag of recruiterResult.additionalFlags) {
    redFlags.push({ label: aiFlag, severity: "medium" });
  }

  const explanation = await generateJobExplanation({
    trustScore,
    verdict,
    subScores,
    redFlags,
    autoHighRisk: scamResult.autoHighRisk,
    additionalFlags: recruiterResult.additionalFlags,
  });

  // Save to DB
  const [saved] = await db
    .insert(jobChecksTable)
    .values({
      inputText: text,
      domainChecked: domainResult.domain ?? undefined,
      domainAgeDays: domainResult.ageDays ?? undefined,
      trustScore,
      verdict,
      autoHighRisk: scamResult.autoHighRisk,
      subScores,
      redFlags,
      explanation,
      selfDeclaration: selfDeclaration ?? undefined,
    })
    .returning();

  res.json({
    id: saved.id,
    trustScore: saved.trustScore,
    verdict: saved.verdict,
    subScores,
    redFlags,
    explanation,
    autoHighRisk: saved.autoHighRisk,
    domainChecked: saved.domainChecked ?? null,
    domainAgeDays: saved.domainAgeDays ?? null,
    selfDeclaration: saved.selfDeclaration ?? null,
    submittedAt: saved.createdAt.toISOString(),
  });
});

router.get("/job-checks", async (req, res): Promise<void> => {
  const params = ListJobChecksQueryParams.safeParse(req.query);
  const limit = params.success ? (params.data.limit ?? 20) : 20;
  const offset = params.success ? (params.data.offset ?? 0) : 0;

  const checks = await db
    .select({
      id: jobChecksTable.id,
      trustScore: jobChecksTable.trustScore,
      verdict: jobChecksTable.verdict,
      autoHighRisk: jobChecksTable.autoHighRisk,
      domainChecked: jobChecksTable.domainChecked,
      createdAt: jobChecksTable.createdAt,
    })
    .from(jobChecksTable)
    .orderBy(desc(jobChecksTable.createdAt))
    .limit(limit)
    .offset(offset);

  res.json(
    checks.map((c) => ({
      id: c.id,
      trustScore: c.trustScore,
      verdict: c.verdict,
      autoHighRisk: c.autoHighRisk,
      domainChecked: c.domainChecked ?? null,
      submittedAt: c.createdAt.toISOString(),
    }))
  );
});

router.get("/job-checks/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetJobCheckParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [check] = await db
    .select()
    .from(jobChecksTable)
    .where(eq(jobChecksTable.id, params.data.id));

  if (!check) {
    res.status(404).json({ error: "Job check not found" });
    return;
  }

  res.json({
    id: check.id,
    trustScore: check.trustScore,
    verdict: check.verdict,
    subScores: check.subScores,
    redFlags: check.redFlags,
    explanation: check.explanation,
    autoHighRisk: check.autoHighRisk,
    domainChecked: check.domainChecked ?? null,
    domainAgeDays: check.domainAgeDays ?? null,
    selfDeclaration: check.selfDeclaration ?? null,
    submittedAt: check.createdAt.toISOString(),
  });
});

export default router;
