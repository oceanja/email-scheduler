import { Router } from "express";
import {
  testDb,
  scheduleEmail,
  getScheduledEmails,
  getSentEmails
} from "./email.controller.js";

const router = Router();

router.get("/test-db", testDb);
router.post("/schedule", scheduleEmail);

router.get("/scheduled", getScheduledEmails);
router.get('/sent', getSentEmails);


export default router;
