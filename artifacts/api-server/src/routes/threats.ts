import { Router } from "express";
import { db, threatsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateThreatBody,
  UpdateThreatBody,
  ListThreatsQueryParams,
  GetThreatParams,
  UpdateThreatParams,
  DeleteThreatParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const query = ListThreatsQueryParams.safeParse(req.query);
  if (!query.success) {
    return res.status(400).json({ error: query.error });
  }
  const { severity, status, limit = 50 } = query.data;

  let q = db.select().from(threatsTable).orderBy(desc(threatsTable.detectedAt));

  const rows = await q.limit(limit);
  const filtered = rows.filter((r) => {
    if (severity && r.severity !== severity) return false;
    if (status && r.status !== status) return false;
    return true;
  });

  return res.json(filtered.map(formatThreat));
});

router.post("/", async (req, res) => {
  const body = CreateThreatBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: body.error });
  }

  const [threat] = await db
    .insert(threatsTable)
    .values({
      ...body.data,
      affectedAssets: body.data.affectedAssets ?? [],
    })
    .returning();

  return res.status(201).json(formatThreat(threat));
});

router.get("/:id", async (req, res) => {
  const params = GetThreatParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error });

  const [threat] = await db
    .select()
    .from(threatsTable)
    .where(eq(threatsTable.id, params.data.id));

  if (!threat) return res.status(404).json({ error: "Not found" });
  return res.json(formatThreat(threat));
});

router.patch("/:id", async (req, res) => {
  const params = UpdateThreatParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error });

  const body = UpdateThreatBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error });

  const [updated] = await db
    .update(threatsTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(threatsTable.id, params.data.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(formatThreat(updated));
});

router.delete("/:id", async (req, res) => {
  const params = DeleteThreatParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error });

  await db.delete(threatsTable).where(eq(threatsTable.id, params.data.id));
  return res.status(204).send();
});

function formatThreat(t: typeof threatsTable.$inferSelect) {
  return {
    ...t,
    affectedAssets: (t.affectedAssets as string[]) ?? [],
    detectedAt: t.detectedAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

export default router;
