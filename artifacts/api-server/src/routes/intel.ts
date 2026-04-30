import { Router } from "express";
import { db, reportsTable } from "@workspace/db";
import { gte, sql } from "drizzle-orm";

const router = Router();

router.get("/intel/feed", async (_req, res) => {
  const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const countExpr = sql<number>`count(*)::int`;

  const rows = await db
    .select({
      type: reportsTable.type,
      count: countExpr,
    })
    .from(reportsTable)
    .where(gte(reportsTable.createdAt, last24h))
    .groupBy(reportsTable.type)
    .orderBy(sql`count(*) desc`)
    .limit(5);

  return res.json({
    updatedAt: new Date().toISOString(),
    trending: rows.map((r) => ({
      type: r.type as "link" | "message",
      count: r.count,
    })),
  });
});

export default router;
