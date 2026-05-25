import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const scansTable = pgTable("scans", {
  id: serial("id").primaryKey(),
  // Delivery channel — how the content arrived ("LINK" | "MESSAGE")
  delivery: text("delivery").notNull(),
  // Scam taxonomy category — what KIND of scam (e.g. "PHISHING", "FRAUD")
  category: text("category").notNull().default("GENERIC_THREAT"),
  content: text("content").notNull(),
  verdict: text("verdict").notNull(),
  confidence: integer("confidence").notNull(),
  summary: text("summary").notNull(),
  advice: text("advice").notNull(),
  threats: jsonb("threats").$type<string[]>().default([]),
  manipulationTactics: jsonb("manipulation_tactics")
    .$type<string[]>()
    .default([]),
  nextSteps: jsonb("next_steps").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertScanSchema = createInsertSchema(scansTable).omit({ id: true, createdAt: true });
export type InsertScan = z.infer<typeof insertScanSchema>;
export type Scan = typeof scansTable.$inferSelect;
