import { Queue } from "bullmq";
import { env } from "../env.js";

export const emailQueue = new Queue("email-queue", {
  connection: env.redis,
});
