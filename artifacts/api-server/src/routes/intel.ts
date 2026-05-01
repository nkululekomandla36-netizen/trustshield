import { Router } from "express";
import { getIntelSummary } from "../lib/intel";

const router = Router();

router.get("/intel/feed", async (_req, res) => {
  const summary = await getIntelSummary();
  return res.json({
    updatedAt: summary.updatedAt,
    trending: summary.trending,
  });
});

router.get("/intel/rising", async (_req, res) => {
  const summary = await getIntelSummary();
  return res.json({
    updatedAt: summary.updatedAt,
    rising: summary.rising,
  });
});

export default router;
