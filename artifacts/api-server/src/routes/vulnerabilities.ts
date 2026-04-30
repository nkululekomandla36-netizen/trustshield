import { Router } from "express";
import { db, vulnerabilitiesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateVulnerabilityBody,
  UpdateVulnerabilityBody,
  ListVulnerabilitiesQueryParams,
  GetVulnerabilityParams,
  UpdateVulnerabilityParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const query = ListVulnerabilitiesQueryParams.safeParse(req.query);
  if (!query.success) {
    return res.status(400).json({ error: query.error });
  }
  const { severity, status, limit = 50 } = query.data;

  const rows = await db
    .select()
    .from(vulnerabilitiesTable)
    .orderBy(desc(vulnerabilitiesTable.discoveredAt))
    .limit(limit);

  const filtered = rows.filter((r) => {
    if (severity && r.severity !== severity) return false;
    if (status && r.status !== status) return false;
    return true;
  });

  return res.json(filtered.map(formatVuln));
});

router.post("/", async (req, res) => {
  const body = CreateVulnerabilityBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: body.error });
  }

  const [vuln] = await db
    .insert(vulnerabilitiesTable)
    .values(body.data)
    .returning();

  return res.status(201).json(formatVuln(vuln));
});

router.get("/:id", async (req, res) => {
  const params = GetVulnerabilityParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error });

  const [vuln] = await db
    .select()
    .from(vulnerabilitiesTable)
    .where(eq(vulnerabilitiesTable.id, params.data.id));

  if (!vuln) return res.status(404).json({ error: "Not found" });
  return res.json(formatVuln(vuln));
});

router.patch("/:id", async (req, res) => {
  const params = UpdateVulnerabilityParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) return res.status(400).json({ error: params.error });

  const body = UpdateVulnerabilityBody.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error });

  const [updated] = await db
    .update(vulnerabilitiesTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(vulnerabilitiesTable.id, params.data.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(formatVuln(updated));
});

function formatVuln(v: typeof vulnerabilitiesTable.$inferSelect) {
  return {
    ...v,
    discoveredAt: v.discoveredAt.toISOString(),
    updatedAt: v.updatedAt.toISOString(),
  };
}

export default router;
