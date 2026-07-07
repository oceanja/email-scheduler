import { Router } from "express";
import {
  testDb,
  scheduleEmail,
  getScheduledEmails,
  getSentEmails,
  getEmailById,
  cancelEmail,
} from "./email.controller.js";

const router = Router();

router.get("/test-db", testDb);
router.post("/schedule", scheduleEmail);

router.get("/scheduled", getScheduledEmails);
router.get("/sent", getSentEmails);

// Dynamic routes last so they don't shadow the static ones above.
router.get("/:id", getEmailById);
router.delete("/:id", cancelEmail);

export default router;
