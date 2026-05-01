import { db, reportsTable } from "@workspace/db";
import { and, gte, lt, sql } from "drizzle-orm";
import {
  keywordsFor,
  toScamCategory,
  type ScamCategory,
} from "@workspace/intelligence";
import { logger } from "./logger";

export interface TrendingPattern {
  category: ScamCategory;
  count: number;
  keywords: readonly string[];
}

export interface RisingPattern {
  category: ScamCategory;
  current: number;
  previous: number;
  change: number;
  keywords: readonly string[];
}

export interface IntelSummary {
  updatedAt: string;
  trending: TrendingPattern[];
  rising: RisingPattern[];
}

export async function getIntelSummary(): Promise<IntelSummary> {
  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const prev24h = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const countExpr = sql<number>`count(*)::int`;

  try {
    const [currentRows, previousRows] = await Promise.all([
      db
        .select({ category: reportsTable.category, count: countExpr })
        .from(reportsTable)
        .where(gte(reportsTable.createdAt, last24h))
        .groupBy(reportsTable.category)
        .orderBy(sql`count(*) desc`),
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
      previousRows.map((p) => [p.category, p.count]),
    );

    const trending: TrendingPattern[] = currentRows.slice(0, 5).map((r) => {
      const category = toScamCategory(r.category);
      return {
        category,
        count: r.count,
        keywords: keywordsFor(category),
      };
    });

    const rising: RisingPattern[] = currentRows
      .map((c) => {
        const prev = prevMap.get(c.category) ?? 0;
        const change =
          prev === 0
            ? c.count > 0
              ? 100
              : 0
            : Math.round(((c.count - prev) / prev) * 100);
        const category = toScamCategory(c.category);
        return {
          category,
          current: c.count,
          previous: prev,
          change,
          keywords: keywordsFor(category),
        };
      })
      .sort((a, b) => b.change - a.change)
      .slice(0, 5);

    return {
      updatedAt: now.toISOString(),
      trending,
      rising,
    };
  } catch (err) {
    logger.error({ err }, "getIntelSummary failed — returning empty intel");
    return {
      updatedAt: now.toISOString(),
      trending: [],
      rising: [],
    };
  }
}
