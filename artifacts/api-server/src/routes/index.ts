import { Router, type IRouter } from "express";
import healthRouter from "./health";
import jobChecksRouter from "./jobChecks";
import candidateChecksRouter from "./candidateChecks";
import verifiedJobsRouter from "./verifiedJobs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(jobChecksRouter);
router.use(candidateChecksRouter);
router.use(verifiedJobsRouter);

export default router;
