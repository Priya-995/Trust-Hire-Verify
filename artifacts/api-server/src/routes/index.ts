import { Router, type IRouter } from "express";
import healthRouter from "./health";
import jobChecksRouter from "./jobChecks";
import candidateChecksRouter from "./candidateChecks";

const router: IRouter = Router();

router.use(healthRouter);
router.use(jobChecksRouter);
router.use(candidateChecksRouter);

export default router;
