import { Router, type IRouter } from "express";
import { db, candidateChecksTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { fetchGitHubStats } from "../lib/github";
import { analyzeCandidateConsistency } from "../lib/groq";
import {
  ScoreCandidateBody,
  ListCandidateChecksQueryParams,
  GetCandidateCheckParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/score-candidate", async (req, res): Promise<void> => {
  const parsed = ScoreCandidateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { githubUsername, resumeText } = parsed.data;
  req.log.info({ githubUsername }, "Scoring candidate");

  const githubStats = await fetchGitHubStats(githubUsername);

  const { consistencyScore, flags } = await analyzeCandidateConsistency({
    resumeText,
    githubUsername,
    publicRepos: githubStats.publicRepos,
    topLanguages: githubStats.topLanguages,
    recentActivityCount: githubStats.recentActivityCount,
    fetchedSuccessfully: githubStats.fetchedSuccessfully,
  });

  const [saved] = await db
    .insert(candidateChecksTable)
    .values({
      githubUsername,
      resumeText,
      consistencyScore,
      githubStats,
      flags,
    })
    .returning();

  res.json({
    id: saved.id,
    consistencyScore: saved.consistencyScore,
    githubStats,
    flags,
    submittedAt: saved.createdAt.toISOString(),
  });
});

router.get("/candidate-checks", async (req, res): Promise<void> => {
  const params = ListCandidateChecksQueryParams.safeParse(req.query);
  const limit = params.success ? (params.data.limit ?? 20) : 20;
  const offset = params.success ? (params.data.offset ?? 0) : 0;

  const checks = await db
    .select({
      id: candidateChecksTable.id,
      consistencyScore: candidateChecksTable.consistencyScore,
      githubUsername: candidateChecksTable.githubUsername,
      createdAt: candidateChecksTable.createdAt,
    })
    .from(candidateChecksTable)
    .orderBy(desc(candidateChecksTable.createdAt))
    .limit(limit)
    .offset(offset);

  res.json(
    checks.map((c) => ({
      id: c.id,
      consistencyScore: c.consistencyScore,
      githubUsername: c.githubUsername,
      submittedAt: c.createdAt.toISOString(),
    }))
  );
});

router.get("/candidate-checks/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetCandidateCheckParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [check] = await db
    .select()
    .from(candidateChecksTable)
    .where(eq(candidateChecksTable.id, params.data.id));

  if (!check) {
    res.status(404).json({ error: "Candidate check not found" });
    return;
  }

  res.json({
    id: check.id,
    consistencyScore: check.consistencyScore,
    githubStats: check.githubStats,
    flags: check.flags,
    submittedAt: check.createdAt.toISOString(),
  });
});

export default router;
