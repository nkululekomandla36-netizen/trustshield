import { Router } from "express";
import { db, incidentsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateIncidentBody,
  UpdateIncidentBody,
  ListIncidentsQueryParams,
  GetIncidentParams,
  UpdateIncidentParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const query = ListIncidentsQueryParams.safeParse(req.query);
  if (!query.success) {
    return res.status(400).json({ error: query.error });
  }
  const { status, priority, limit = 50 } = query.data;

  const rows = await db
    .select()
    .from(incidentsTable)
    .orderBy(desc(incidentsTable.openedAt))
    .limit(limit);

  const filtered = rows.filter((r) => {
    if (status && r.status !== status) return false;
    if (priority && r.priority !== priority) return false;
    return true;
  });

  return res.json(filtered.map(formatIncident));
});

router.post("/", async (req, res) => {
  const body = CreateIncidentBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: body.error });
  }

  const [incident] = await db
    .insert(incidentsTable)
    .values({
      ...body.data,
      affectedSystems: body.data.affectedSystems ?? [],
    })
    .returning();

  return res.status(201).json(formatIncident(incident));
});

router.get("/:id", async (req, res) => {
  const params = GetIncidentParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error });

  const [incident] = await db
    .select()
    .from(incidentsTable)
    .where(eq(incidentsTable.id, params.data.id));

  if (!incident) return res.status(404).json({ error: "Not found" });
  return res.json(formatIncident(incident));
});

router.patch("/:id", async (req, res) => {
  const params = UpdateIncidentParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error });

  const body = UpdateIncidentBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error });

  const setData: Record<string, unknown> = { ...body.data, updatedAt: new Date() };
  if (body.data.status === "resolved" || body.data.status === "closed") {
    setData.resolvedAt = new Date();
  }

  const [updated] = await db
    .update(incidentsTable)
    .set(setData)
    .where(eq(incidentsTable.id, params.data.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(formatIncident(updated));
});

function formatIncident(i: typeof incidentsTable.$inferSelect) {
  return {
    ...i,
    affectedSystems: (i.affectedSystems as string[]) ?? [],
    openedAt: i.openedAt.toISOString(),
    resolvedAt: i.resolvedAt?.toISOString() ?? null,
    updatedAt: i.updatedAt.toISOString(),
  };
}

export default router;
