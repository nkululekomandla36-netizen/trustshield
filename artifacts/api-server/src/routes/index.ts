import { Router, type IRouter } from "express";
import healthRouter from "./health";
import scanRouter from "./scan";
import reportsRouter from "./reports";
import intelRouter from "./intel";
import threatReportRouter from "./threat-report";

const router: IRouter = Router();

router.use(healthRouter);
router.use(scanRouter);
router.use(reportsRouter);
router.use(intelRouter);
router.use(threatReportRouter);

export default router;
