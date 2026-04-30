import { Router } from "express";
import { db, reportsTable } from "@workspace/db";
import { and, gte, lt, sql } from "drizzle-orm";
import { toScamCategory } from "@workspace/intelligence";

const router = Router();

router.get("/intel/feed", async (_req, res) => {
  const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const countExpr = sql<number>`count(*)::int`;

  const rows = await db
    .select({
      category: reportsTable.category,
      count: countExpr,
    })
    .from(reportsTable)
    .where(gte(reportsTable.createdAt, last24h))
    .groupBy(reportsTable.category)
    .orderBy(sql`count(*) desc`)
    .limit(5);

  return res.json({
    updatedAt: new Date().toISOString(),
    trending: rows.map((r) => ({
      category: toScamCategory(r.category),
      count: r.count,
    })),
  });
});

router.get("/intel/rising", async (_req, res) => {
  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const prev24h = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const countExpr = sql<number>`count(*)::int`;

  const [current, previous] = await Promise.all([
    db
      .select({ category: reportsTable.category, count: countExpr })
      .from(reportsTable)
      .where(gte(reportsTable.createdAt, last24h))
      .groupBy(reportsTable.category),
    db
      .select({ category: reportsTable.category, count: countExpr })
      .from(reportsTable)
      .where(
        and(
          gte(reportsTable.createdAt, prev24h),
          lt(reportsTable.createdAt, last24h),
        ),
      )
      .groupBy(reportsTable.category),
  ]);

  const prevMap = new Map<string, number>(
    previous.map((p) => [p.category, p.count]),
  );

  const rising = current
    .map((c) => {
      const prev = prevMap.get(c.category) ?? 0;
      const change =
        prev === 0
          ? c.count > 0
            ? 100
            : 0
          : Math.round(((c.count - prev) / prev) * 100);
      return {
        category: toScamCategory(c.category),
        current: c.count,
        previous: prev,
        change,
      };
    })
    .sort((a, b) => b.change - a.change)
    .slice(0, 5);

  return res.json({
    updatedAt: now.toISOString(),
    rising,
  });
});

export default router;
