import { Router } from "express";
import { db, reportsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { CreateReportBody } from "@workspace/api-zod";
import {
  toScamCategory,
  toDeliveryType,
  DEFAULT_CATEGORY,
} from "@workspace/intelligence";

const router = Router();

router.get("/reports", async (req, res) => {
  const raw = Number(req.query.limit);
  const limit = Number.isFinite(raw) && raw > 0 ? Math.min(Math.floor(raw), 100) : 20;
  const rows = await db
    .select()
    .from(reportsTable)
    .orderBy(desc(reportsTable.createdAt))
    .limit(limit);

  return res.json(rows.map(formatReport));
});

router.post("/reports", async (req, res) => {
  const body = CreateReportBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: "Invalid request", details: body.error });
  }

  const delivery = toDeliveryType(body.data.delivery);
  const category = toScamCategory(body.data.category, DEFAULT_CATEGORY);

  const [saved] = await db
    .insert(reportsTable)
    .values({
      delivery,
      category,
      content: body.data.content,
    })
    .returning();

  return res.json(formatReport(saved));
});

function formatReport(r: typeof reportsTable.$inferSelect) {
  return {
    ...r,
    delivery: toDeliveryType(r.delivery),
    category: toScamCategory(r.category, DEFAULT_CATEGORY),
    createdAt: r.createdAt.toISOString(),
  };
}

export default router;
