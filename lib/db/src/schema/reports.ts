import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const reportsTable = pgTable("reports", {
  id: serial("id").primaryKey(),
  // Delivery channel — how the content arrived ("link" | "message")
  type: text("type").notNull(),
  // Scam taxonomy category — what KIND of scam (e.g. "PHISHING", "FRAUD")
  category: text("category").notNull().default("GENERIC_THREAT"),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Report = typeof reportsTable.$inferSelect;
