import { Router } from "express";
import { testDb,scheduleEmail } from "./email.controller.js";

const router = Router();

router.get("/test-db", testDb);
router.post("/schedule", scheduleEmail);

export default router;
