import { Router } from "express";
import { db, threatsTable, vulnerabilitiesTable, incidentsTable, assetsTable } from "@workspace/db";
import { desc, sql } from "drizzle-orm";

const router = Router();

router.get("/summary", async (_req, res) => {
  const threats = await db.select().from(threatsTable);
  const vulnerabilities = await db.select().from(vulnerabilitiesTable);
  const incidents = await db.select().from(incidentsTable);
  const assets = await db.select().from(assetsTable);

  const activeThreats = threats.filter((t) => t.status === "active").length;
  const criticalThreats = threats.filter((t) => t.severity === "critical" && t.status === "active").length;
  const openVulnerabilities = vulnerabilities.filter((v) => v.status === "open" || v.status === "in_progress").length;
  const criticalVulnerabilities = vulnerabilities.filter((v) => v.severity === "critical").length;
  const openIncidents = incidents.filter((i) => i.status !== "resolved" && i.status !== "closed").length;
  const p1Incidents = incidents.filter((i) => i.priority === "p1" && i.status !== "resolved" && i.status !== "closed").length;
  const totalAssets = assets.length;
  const criticalAssets = assets.filter((a) => a.riskLevel === "critical").length;

  const threatsByStatus: Record<string, number> = {};
  for (const t of threats) {
    threatsByStatus[t.status] = (threatsByStatus[t.status] ?? 0) + 1;
  }

  const vulnerabilitiesBySeverity: Record<string, number> = {};
  for (const v of vulnerabilities) {
    vulnerabilitiesBySeverity[v.severity] = (vulnerabilitiesBySeverity[v.severity] ?? 0) + 1;
  }

  const incidentsByPriority: Record<string, number> = {};
  for (const i of incidents) {
    incidentsByPriority[i.priority] = (incidentsByPriority[i.priority] ?? 0) + 1;
  }

  const resolvedRatio = threats.length > 0
    ? threats.filter((t) => t.status === "resolved").length / threats.length
    : 1;
  const criticalPenalty = (criticalThreats * 5) + (p1Incidents * 10) + (criticalVulnerabilities * 3);
  const securityScore = Math.max(0, Math.min(100, Math.round(70 + resolvedRatio * 30 - criticalPenalty)));

  return res.json({
    activeThreats,
    criticalThreats,
    openVulnerabilities,
    criticalVulnerabilities,
    openIncidents,
    p1Incidents,
    totalAssets,
    criticalAssets,
    threatsByStatus,
    vulnerabilitiesBySeverity,
    incidentsByPriority,
    securityScore,
  });
});

router.get("/recent-activity", async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 20), 50);

  const recentThreats = await db
    .select()
    .from(threatsTable)
    .orderBy(desc(threatsTable.detectedAt))
    .limit(limit);

  const recentVulns = await db
    .select()
    .from(vulnerabilitiesTable)
    .orderBy(desc(vulnerabilitiesTable.discoveredAt))
    .limit(limit);

  const recentIncidents = await db
    .select()
    .from(incidentsTable)
    .orderBy(desc(incidentsTable.openedAt))
    .limit(limit);

  const events: {
    id: number;
    type: string;
    title: string;
    description: string;
    severity: string;
    timestamp: string;
    entityType: string;
    entityId: number;
  }[] = [];

  for (const t of recentThreats) {
    events.push({
      id: t.id,
      type: t.status === "resolved" ? "threat_mitigated" : "threat_detected",
      title: t.title,
      description: `${t.type} threat detected from ${t.source ?? "unknown source"}`,
      severity: t.severity,
      timestamp: t.detectedAt.toISOString(),
      entityType: "threat",
      entityId: t.id,
    });
  }

  for (const v of recentVulns) {
    events.push({
      id: v.id + 1000,
      type: "vulnerability_found",
      title: v.title,
      description: `${v.severity} vulnerability in ${v.affectedSystem}`,
      severity: v.severity,
      timestamp: v.discoveredAt.toISOString(),
      entityType: "vulnerability",
      entityId: v.id,
    });
  }

  for (const i of recentIncidents) {
    events.push({
      id: i.id + 2000,
      type: i.status === "resolved" || i.status === "closed" ? "incident_resolved" : "incident_opened",
      title: i.title,
      description: `${i.priority.toUpperCase()} incident — ${i.category}`,
      severity: i.priority === "p1" ? "critical" : i.priority === "p2" ? "high" : i.priority === "p3" ? "medium" : "low",
      timestamp: i.openedAt.toISOString(),
      entityType: "incident",
      entityId: i.id,
    });
  }

  events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return res.json(events.slice(0, limit));
});

router.get("/threat-trends", async (_req, res) => {
  const days = 14;
  const trends = [];
  const now = new Date();

  const threats = await db.select().from(threatsTable);
  const vulns = await db.select().from(vulnerabilitiesTable);
  const incidents = await db.select().from(incidentsTable);

  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(now);
    day.setDate(day.getDate() - i);
    const dateStr = day.toISOString().split("T")[0];
    const dayStart = new Date(dateStr + "T00:00:00.000Z");
    const dayEnd = new Date(dateStr + "T23:59:59.999Z");

    const dayThreats = threats.filter((t) => t.detectedAt >= dayStart && t.detectedAt <= dayEnd).length;
    const dayVulns = vulns.filter((v) => v.discoveredAt >= dayStart && v.discoveredAt <= dayEnd).length;
    const dayIncidents = incidents.filter((inc) => inc.openedAt >= dayStart && inc.openedAt <= dayEnd).length;

    trends.push({
      date: dateStr,
      threats: dayThreats,
      vulnerabilities: dayVulns,
      incidents: dayIncidents,
    });
  }

  return res.json(trends);
});

export default router;
