import { Router, type IRouter } from "express";
import healthRouter from "./health";
import threatsRouter from "./threats";
import vulnerabilitiesRouter from "./vulnerabilities";
import incidentsRouter from "./incidents";
import assetsRouter from "./assets";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/threats", threatsRouter);
router.use("/vulnerabilities", vulnerabilitiesRouter);
router.use("/incidents", incidentsRouter);
router.use("/assets", assetsRouter);
router.use("/dashboard", dashboardRouter);

export default router;
