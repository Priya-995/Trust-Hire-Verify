import { pgTable, serial, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const jobChecksTable = pgTable("job_checks", {
  id: serial("id").primaryKey(),
  inputText: text("input_text").notNull(),
  domainChecked: text("domain_checked"),
  domainAgeDays: integer("domain_age_days"),
  trustScore: integer("trust_score").notNull(),
  verdict: text("verdict").notNull(), // 'trusted' | 'caution' | 'high_risk'
  autoHighRisk: boolean("auto_high_risk").notNull().default(false),
  subScores: jsonb("sub_scores").notNull(),
  redFlags: jsonb("red_flags").notNull(),
  explanation: text("explanation").notNull(),
  selfDeclaration: jsonb("self_declaration"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertJobCheckSchema = createInsertSchema(jobChecksTable).omit({
  id: true,
  createdAt: true,
});
export type InsertJobCheck = z.infer<typeof insertJobCheckSchema>;
export type JobCheck = typeof jobChecksTable.$inferSelect;
