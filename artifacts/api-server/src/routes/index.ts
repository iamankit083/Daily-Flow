import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import habitsRouter from "./habits";
import completionsRouter from "./completions";
import analyticsRouter from "./analytics";
import aiCoachRouter from "./aiCoach";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(habitsRouter);
router.use(completionsRouter);
router.use(analyticsRouter);
router.use(aiCoachRouter);

export default router;
