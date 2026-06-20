import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const fitChecksTable = pgTable("fit_checks", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  githubUsername: text("github_username").notNull(),
  matchPercent: integer("match_percent").notNull(),
  coveredSkills: jsonb("covered_skills").notNull(),
  gapSkills: jsonb("gap_skills").notNull(),
  gapExplanation: text("gap_explanation").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFitCheckSchema = createInsertSchema(fitChecksTable).omit({
  id: true,
  createdAt: true,
});
export type InsertFitCheck = z.infer<typeof insertFitCheckSchema>;
export type FitCheck = typeof fitChecksTable.$inferSelect;
