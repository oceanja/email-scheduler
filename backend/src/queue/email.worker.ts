import { Worker } from "bullmq";
import { Redis } from "ioredis";
import prisma from "../db/prisma.ts";
import { transporter } from "../utils/mailer.ts";
import nodemailer from "nodemailer";

const connection = new Redis({
  host: "127.0.0.1",
  port: 6379,
  maxRetriesPerRequest: null,
});

const MAX_PER_HOUR = Number(process.env.MAX_EMAILS_PER_HOUR || 100);

new Worker(
  "email-queue",
  async (job) => {
    const { emailJobId } = job.data;

    const emailJob = await prisma.emailJob.findUnique({
      where: { id: emailJobId },
    });

    if (!emailJob) return;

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

      const count = await connection.incr(rateKey);

      if (count === 1) {
        // expire at end of hour
        const endOfHour = new Date(now);
        endOfHour.setUTCMinutes(59, 59, 999);
        await connection.expireat(rateKey, Math.floor(endOfHour.getTime() / 1000));
      }

      if (count > MAX_PER_HOUR) {
        // ⏳ Delay email to next hour
        const nextHour = new Date(now);
        nextHour.setUTCHours(nextHour.getUTCHours() + 1, 0, 0, 0);

        await prisma.emailRecipient.update({
          where: { id: r.id },
          data: {
            scheduledAt: nextHour,
          },
        });

        console.log("⏳ Rate limit hit, rescheduled:", r.email);
        continue;
      }

      // ✅ SEND EMAIL
      const info = await transporter.sendMail({
        from: "ReachInbox <no-reply@reachinbox.dev>",
        to: r.email,
        subject: emailJob.subject,
        text: emailJob.body,
      });

      console.log("📨 Preview:", nodemailer.getTestMessageUrl(info));

      await prisma.emailRecipient.update({
        where: { id: r.id },
        data: {
          status: "sent",
          sentAt: new Date(),
        },
      });

      // ⏱ Delay between emails (throttle)
      await new Promise((res) => setTimeout(res, emailJob.delayBetweenEmails * 1000));
    }
  },
  {
    connection,
    concurrency: 2,
  }
);
