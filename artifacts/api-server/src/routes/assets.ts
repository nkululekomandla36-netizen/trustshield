import { Router } from "express";
import { db, assetsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateAssetBody,
  UpdateAssetBody,
  ListAssetsQueryParams,
  GetAssetParams,
  UpdateAssetParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const query = ListAssetsQueryParams.safeParse(req.query);
  if (!query.success) {
    return res.status(400).json({ error: query.error });
  }
  const { type, riskLevel, limit = 50 } = query.data;

  const rows = await db
    .select()
    .from(assetsTable)
    .orderBy(desc(assetsTable.createdAt))
    .limit(limit);

  const filtered = rows.filter((r) => {
    if (type && r.type !== type) return false;
    if (riskLevel && r.riskLevel !== riskLevel) return false;
    return true;
  });

  return res.json(filtered.map(formatAsset));
});

router.post("/", async (req, res) => {
  const body = CreateAssetBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: body.error });
  }

  const [asset] = await db.insert(assetsTable).values(body.data).returning();
  return res.status(201).json(formatAsset(asset));
});

router.get("/:id", async (req, res) => {
  const params = GetAssetParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error });

  const [asset] = await db
    .select()
    .from(assetsTable)
    .where(eq(assetsTable.id, params.data.id));

  if (!asset) return res.status(404).json({ error: "Not found" });
  return res.json(formatAsset(asset));
});

router.patch("/:id", async (req, res) => {
  const params = UpdateAssetParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error });

  const body = UpdateAssetBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error });

  const [updated] = await db
    .update(assetsTable)
    .set(body.data)
    .where(eq(assetsTable.id, params.data.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(formatAsset(updated));
});

function formatAsset(a: typeof assetsTable.$inferSelect) {
  return {
    ...a,
    lastSeen: a.lastSeen?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
  };
}

export default router;
