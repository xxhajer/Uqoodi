import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import contractsRouter from "./contracts";
import dashboardRouter from "./dashboard";
import voiceRouter from "./voice";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(contractsRouter);
router.use(dashboardRouter);
router.use(voiceRouter);

export default router;
