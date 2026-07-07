import { Request, Response } from "express";
import prisma from "../../db/prisma.js";
import { scheduleEmailService } from "./email.service.js";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type RecipientLike = { status: string };

/** Derive a campaign-level status from its recipients. */
const deriveStatus = (recipients: RecipientLike[]) => {
  const total = recipients.length;
  const sent = recipients.filter((r) => r.status === "sent").length;
  if (total > 0 && sent === total) return "sent";
  if (sent > 0) return "sending";
  return "scheduled";
};

export const testDb = async (_req: Request, res: Response) => {
  try {
    const result = await prisma.$queryRaw`SELECT 1`;
    res.json({ message: "DB connected successfully", result });
  } catch (error) {
    res.status(500).json({ message: "DB connection failed", error });
  }
};

export const scheduleEmail = async (req: Request, res: Response) => {
  try {
    const {
      subject,
      body,
      emails,
      startTime,
      delayBetweenEmails,
      hourlyLimit,
      userEmail,
      userName,
    } = req.body;

    // ---------------- VALIDATIONS ----------------

    if (!subject || typeof subject !== "string" || !subject.trim()) {
      return res.status(400).json({ message: "Subject is required" });
    }

    if (!body || typeof body !== "string" || !body.trim()) {
      return res.status(400).json({ message: "Email body is required" });
    }

    if (!Array.isArray(emails) || emails.length === 0) {
      return res
        .status(400)
        .json({ message: "At least one recipient email is required" });
    }

    const invalidEmail = emails.find(
      (email) => typeof email !== "string" || !emailRegex.test(email)
    );

    if (invalidEmail) {
      return res
        .status(400)
        .json({ message: `Invalid email detected: ${invalidEmail}` });
    }

    if (
      typeof delayBetweenEmails !== "number" ||
      isNaN(delayBetweenEmails) ||
      delayBetweenEmails < 0
    ) {
      return res
        .status(400)
        .json({ message: "delayBetweenEmails must be a non-negative number" });
    }

    if (typeof hourlyLimit !== "number" || isNaN(hourlyLimit) || hourlyLimit <= 0) {
      return res
        .status(400)
        .json({ message: "hourlyLimit must be greater than 0" });
    }

    if (!startTime || isNaN(Date.parse(startTime))) {
      return res.status(400).json({ message: "Invalid or missing startTime" });
    }

    // ---------------- SERVICE CALL ----------------

    const job = await scheduleEmailService({
      subject: subject.trim(),
      body: body.trim(),
      emails: [...new Set(emails as string[])], // de-dupe recipients
      startTime,
      delayBetweenEmails,
      hourlyLimit,
      userEmail:
        typeof userEmail === "string" && userEmail.trim()
          ? userEmail.trim()
          : "dev@local",
      userName:
        typeof userName === "string" && userName.trim() ? userName.trim() : null,
    });

    res.json({ message: "Email scheduled successfully", jobId: job.id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to schedule email" });
  }
};

export const getScheduledEmails = async (_req: Request, res: Response) => {
  try {
    const jobs = await prisma.emailJob.findMany({
      include: { recipients: { orderBy: { scheduledAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });

    const formatted = jobs.map((job) => ({
      id: job.id,
      subject: job.subject,
      body: job.body,
      startTime: job.startTime,
      delayBetweenEmails: job.delayBetweenEmails,
      hourlyLimit: job.hourlyLimit,
      recipients: job.recipients.map((r) => ({
        email: r.email,
        scheduledAt: r.scheduledAt,
        status: r.status,
        sentAt: r.sentAt,
      })),
      status: deriveStatus(job.recipients),
      createdAt: job.createdAt,
    }));

    res.json(formatted);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch scheduled emails" });
  }
};

export const getEmailById = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const job = await prisma.emailJob.findUnique({
      where: { id },
      include: { recipients: { orderBy: { scheduledAt: "asc" } } },
    });

    if (!job) {
      return res.status(404).json({ message: "Email job not found" });
    }

    res.json({
      id: job.id,
      subject: job.subject,
      body: job.body,
      startTime: job.startTime,
      delayBetweenEmails: job.delayBetweenEmails,
      hourlyLimit: job.hourlyLimit,
      recipients: job.recipients.map((r) => ({
        email: r.email,
        scheduledAt: r.scheduledAt,
        status: r.status,
        sentAt: r.sentAt,
      })),
      status: deriveStatus(job.recipients),
      createdAt: job.createdAt,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch email" });
  }
};

export const cancelEmail = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const job = await prisma.emailJob.findUnique({
      where: { id },
    });

    if (!job) {
      return res.status(404).json({ message: "Email job not found" });
    }

    // Remove recipients first (FK), then the job. Any delayed BullMQ job that
    // later fires becomes a no-op because the worker won't find this job.
    await prisma.emailRecipient.deleteMany({ where: { emailJobId: job.id } });
    await prisma.emailJob.delete({ where: { id: job.id } });

    res.json({ message: "Email campaign cancelled" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to cancel email" });
  }
};

export const getSentEmails = async (_req: Request, res: Response) => {
  try {
    const jobs = await prisma.emailJob.findMany({
      include: { recipients: true },
      orderBy: { createdAt: "desc" },
    });

    const sentEmails = jobs.flatMap((job) =>
      job.recipients
        .filter((r) => r.status === "sent")
        .map((r) => ({
          id: `${job.id}-${r.email}`,
          to: r.email,
          subject: job.subject,
          preview: job.body,
          sentAt: r.sentAt,
          time: r.sentAt ? new Date(r.sentAt).toLocaleString() : "—",
        }))
    );

    // Newest sent first.
    sentEmails.sort((a, b) => {
      const ta = a.sentAt ? new Date(a.sentAt).getTime() : 0;
      const tb = b.sentAt ? new Date(b.sentAt).getTime() : 0;
      return tb - ta;
    });

    res.json(sentEmails);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch sent emails" });
  }
};
