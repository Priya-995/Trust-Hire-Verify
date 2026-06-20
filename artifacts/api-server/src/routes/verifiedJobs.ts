import { Router, type IRouter } from "express";
import { db, jobChecksTable, verifiedJobsTable, fitChecksTable } from "@workspace/db";
import { desc, eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { fetchGitHubStats } from "../lib/github";
import { analyzeFit } from "../lib/fitCheck";
import {
  PublishJobBody,
  ListVerifiedJobsQueryParams,
  GetVerifiedJobParams,
  CheckFitParams,
  CheckFitBody,
  ListFitChecksQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/fit-checks", async (req, res): Promise<void> => {
  const params = ListFitChecksQueryParams.safeParse(req.query);
  if (!params.success || !params.data.githubUsername) {
    res.status(400).json({ error: "githubUsername query parameter is required" });
    return;
  }

  const { githubUsername } = params.data;

  // Fetch fit checks for this user, joined with verified_jobs to get job_title
  const checks = await db
    .select({
      id: fitChecksTable.id,
      slug: fitChecksTable.slug,
      matchPercent: fitChecksTable.matchPercent,
      coveredSkills: fitChecksTable.coveredSkills,
      gapSkills: fitChecksTable.gapSkills,
      gapExplanation: fitChecksTable.gapExplanation,
      createdAt: fitChecksTable.createdAt,
      jobTitle: verifiedJobsTable.jobTitle,
    })
    .from(fitChecksTable)
    .leftJoin(verifiedJobsTable, eq(fitChecksTable.slug, verifiedJobsTable.slug))
    .where(eq(fitChecksTable.githubUsername, githubUsername))
    .orderBy(desc(fitChecksTable.createdAt));

  res.json(
    checks.map((c) => ({
      id: c.id,
      slug: c.slug,
      jobTitle: c.jobTitle ?? c.slug,
      matchPercent: c.matchPercent,
      coveredSkills: c.coveredSkills,
      gapSkills: c.gapSkills,
      gapExplanation: c.gapExplanation,
      checkedAt: c.createdAt.toISOString(),
    }))
  );
});

router.post("/jobs/publish", async (req, res): Promise<void> => {
  const parsed = PublishJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { jobCheckId, applyLink, jobTitle } = parsed.data;

  // Look up the job check
  const [jobCheck] = await db
    .select()
    .from(jobChecksTable)
    .where(eq(jobChecksTable.id, jobCheckId));

  if (!jobCheck) {
    res.status(404).json({ error: "Job check not found" });
    return;
  }

  // Enforce trust score >= 70 on the server side — no exceptions
  if (jobCheck.trustScore < 70) {
    res.status(400).json({
      error: `Only jobs with a Trust Score of 70 or above can be published. This job scored ${jobCheck.trustScore}/100.`,
    });
    return;
  }

  const slug = nanoid(8);

  const [published] = await db
    .insert(verifiedJobsTable)
    .values({
      slug,
      jobCheckId,
      trustScore: jobCheck.trustScore,
      subScores: jobCheck.subScores as object,
      redFlags: jobCheck.redFlags as object,
      jdText: jobCheck.inputText,
      explanation: jobCheck.explanation,
      applyLink,
      jobTitle,
    })
    .returning();

  req.log.info({ slug, jobCheckId, trustScore: jobCheck.trustScore }, "Job published to board");

  res.status(201).json({
    slug: published.slug,
    jobTitle: published.jobTitle,
    trustScore: published.trustScore,
    subScores: published.subScores,
    redFlags: published.redFlags,
    explanation: published.explanation,
    applyLink: published.applyLink,
    publishedAt: published.createdAt.toISOString(),
  });
});

router.get("/jobs", async (req, res): Promise<void> => {
  const params = ListVerifiedJobsQueryParams.safeParse(req.query);
  const limit = params.success ? (params.data.limit ?? 50) : 50;
  const offset = params.success ? (params.data.offset ?? 0) : 0;

  const jobs = await db
    .select()
    .from(verifiedJobsTable)
    .orderBy(desc(verifiedJobsTable.createdAt))
    .limit(limit)
    .offset(offset);

  res.json(
    jobs.map((j) => ({
      slug: j.slug,
      jobTitle: j.jobTitle,
      trustScore: j.trustScore,
      explanationExcerpt: j.explanation.slice(0, 120) + (j.explanation.length > 120 ? "…" : ""),
      publishedAt: j.createdAt.toISOString(),
    }))
  );
});

router.get("/jobs/:slug", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  const params = GetVerifiedJobParams.safeParse({ slug: raw });
  if (!params.success) {
    res.status(400).json({ error: "Invalid slug" });
    return;
  }

  const [job] = await db
    .select()
    .from(verifiedJobsTable)
    .where(eq(verifiedJobsTable.slug, params.data.slug));

  if (!job) {
    res.status(404).json({ error: "Verified job not found" });
    return;
  }

  res.json({
    slug: job.slug,
    jobTitle: job.jobTitle,
    trustScore: job.trustScore,
    subScores: job.subScores,
    redFlags: job.redFlags,
    explanation: job.explanation,
    applyLink: job.applyLink,
    publishedAt: job.createdAt.toISOString(),
  });
});

router.post("/jobs/:slug/check-fit", async (req, res): Promise<void> => {
  const rawSlug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;
  const slugParams = CheckFitParams.safeParse({ slug: rawSlug });
  if (!slugParams.success) {
    res.status(400).json({ error: "Invalid slug" });
    return;
  }

  const bodyParsed = CheckFitBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const { githubUsername, resumeText } = bodyParsed.data;

  // Look up the verified job
  const [job] = await db
    .select()
    .from(verifiedJobsTable)
    .where(eq(verifiedJobsTable.slug, slugParams.data.slug));

  if (!job) {
    res.status(404).json({ error: "Verified job not found" });
    return;
  }

  // Fetch GitHub data for the candidate
  const githubStats = await fetchGitHubStats(githubUsername);

  // Analyze fit against the stored JD text
  const fitResult = await analyzeFit({
    jdText: job.jdText,
    resumeText,
    githubUsername,
    githubLanguages: githubStats.topLanguages,
  });

  // Save to fit_checks for history
  await db.insert(fitChecksTable).values({
    slug: job.slug,
    githubUsername,
    matchPercent: fitResult.matchPercent,
    coveredSkills: fitResult.coveredSkills,
    gapSkills: fitResult.gapSkills,
    gapExplanation: fitResult.gapExplanation,
  });

  req.log.info({ slug: job.slug, githubUsername, matchPercent: fitResult.matchPercent }, "Fit check completed");

  res.json({
    matchPercent: fitResult.matchPercent,
    coveredSkills: fitResult.coveredSkills,
    gapSkills: fitResult.gapSkills,
    gapExplanation: fitResult.gapExplanation,
  });
});

export default router;
