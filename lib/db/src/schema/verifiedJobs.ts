import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const verifiedJobsTable = pgTable("verified_jobs", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  jobCheckId: integer("job_check_id").notNull(),
  trustScore: integer("trust_score").notNull(),
  subScores: jsonb("sub_scores").notNull(),
  redFlags: jsonb("red_flags").notNull(),
  jdText: text("jd_text").notNull(),
  explanation: text("explanation").notNull(),
  applyLink: text("apply_link").notNull(),
  jobTitle: text("job_title").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertVerifiedJobSchema = createInsertSchema(verifiedJobsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertVerifiedJob = z.infer<typeof insertVerifiedJobSchema>;
export type VerifiedJob = typeof verifiedJobsTable.$inferSelect;
