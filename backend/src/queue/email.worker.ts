import { env } from "../env.js";
import { Worker } from "bullmq";
import { Redis } from "ioredis";
import nodemailer from "nodemailer";
import prisma from "../db/prisma.js";
import { transporter } from "../utils/mailer.js";
import { emailQueue } from "./email.queue.js";

// Dedicated client for the rate-limit counter (INCR/EXPIRE/DECR).
const redis = new Redis(env.redis);

const worker = new Worker(
  "email-queue",
  async (job) => {
    const { emailJobId } = job.data;
    console.log(`▶️  Processing job ${job.id} (campaign ${emailJobId})`);

    const emailJob = await prisma.emailJob.findUnique({
      where: { id: emailJobId },
    });

    if (!emailJob) {
      console.log(`⚠️  Campaign ${emailJobId} not found — skipping (likely cancelled)`);
      return;
    }

    // Effective hourly cap = the lower of the job's chosen limit and the
    // global safety limit, so a single job can never exceed the system cap.
    const limit = Math.min(emailJob.hourlyLimit, env.maxEmailsPerHour);

    const recipients = await prisma.emailRecipient.findMany({
      where: {
        emailJobId,
        status: "pending",
      },
      orderBy: { scheduledAt: "asc" },
    });

    for (const r of recipients) {
      const now = new Date();
      const hourKey = `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}-${now.getUTCHours()}`;
      const rateKey = `rate:${emailJob.userId}:${hourKey}`;

      const count = await redis.incr(rateKey);

      if (count === 1) {
        // First send this hour — expire the counter at the end of the hour.
        const endOfHour = new Date(now);
        endOfHour.setUTCMinutes(59, 59, 999);
        await redis.expireat(rateKey, Math.floor(endOfHour.getTime() / 1000));
      }

      if (count > limit) {
        // Over the hourly limit: give back the slot we just consumed and
        // re-enqueue this job to run at the start of the next hour. The
        // remaining recipients stay "pending" and are picked up then — no
        // emails are dropped and none are sent twice.
        await redis.decr(rateKey);

        const nextHour = new Date(now);
        nextHour.setUTCHours(now.getUTCHours() + 1, 0, 0, 0);

        await emailQueue.add(
          "send-email",
          { emailJobId },
          {
            delay: Math.max(nextHour.getTime() - Date.now(), 0),
            removeOnComplete: true,
            attempts: 3,
          }
        );

        console.log("⏳ Hourly limit reached, rescheduled remaining to next hour");
        break;
      }

      // ✅ SEND EMAIL
      const info = await transporter.sendMail({
        from: env.smtpFrom,
        to: r.email,
        subject: emailJob.subject,
        text: emailJob.body,
      });

      console.log("📨 Sent to", r.email, "— preview:", nodemailer.getTestMessageUrl(info));

      await prisma.emailRecipient.update({
        where: { id: r.id },
        data: {
          status: "sent",
          sentAt: new Date(),
        },
      });

      // ⏱ Throttle: wait the configured delay before the next email.
      if (emailJob.delayBetweenEmails > 0) {
        await new Promise((res) =>
          setTimeout(res, emailJob.delayBetweenEmails * 1000)
        );
      }
    }
  },
  {
    connection: env.redis,
    concurrency: env.workerConcurrency,
  }
);

worker.on("failed", (job, err) => {
  console.error(`❌ Job ${job?.id} failed:`, err?.message || err);
});
worker.on("error", (err) => {
  console.error("❌ Worker error:", err?.message || err);
});
worker.on("ready", () => {
  console.log("✅ Worker connected to Redis and ready");
});

console.log("Email worker started");
