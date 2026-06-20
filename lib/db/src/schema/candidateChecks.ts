import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const candidateChecksTable = pgTable("candidate_checks", {
  id: serial("id").primaryKey(),
  githubUsername: text("github_username").notNull(),
  resumeText: text("resume_text").notNull(),
  consistencyScore: integer("consistency_score").notNull(),
  githubStats: jsonb("github_stats").notNull(),
  flags: jsonb("flags").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCandidateCheckSchema = createInsertSchema(candidateChecksTable).omit({
  id: true,
  createdAt: true,
});
export type InsertCandidateCheck = z.infer<typeof insertCandidateCheckSchema>;
export type CandidateCheck = typeof candidateChecksTable.$inferSelect;
