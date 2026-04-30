import { Router, type IRouter } from "express";
import healthRouter from "./health";
import scanRouter from "./scan";
import reportsRouter from "./reports";
import intelRouter from "./intel";

const router: IRouter = Router();

router.use(healthRouter);
router.use(scanRouter);
router.use(reportsRouter);
router.use(intelRouter);

export default router;
