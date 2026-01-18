import { Request, Response } from "express";
import prisma from "../../db/prisma.js";
import { scheduleEmailService } from "./email.service.js";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const testDb = async (req: Request, res: Response) => {
  try {
    const result = await prisma.$queryRaw`SELECT 1`;
    res.json({
      message: "DB connected successfully",
      result,
    });
  } catch (error) {
    res.status(500).json({
      message: "DB connection failed",
      error,
    });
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
    } = req.body;

    // ---------------- VALIDATIONS ----------------

    if (!subject || typeof subject !== "string" || !subject.trim()) {
      return res.status(400).json({
        message: "Subject is required",
      });
    }

    if (!body || typeof body !== "string" || !body.trim()) {
      return res.status(400).json({
        message: "Email body is required",
      });
    }

    if (!Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({
        message: "At least one recipient email is required",
      });
    }

    const invalidEmail = emails.find(
      (email) => typeof email !== "string" || !emailRegex.test(email)
    );

    if (invalidEmail) {
      return res.status(400).json({
        message: `Invalid email detected: ${invalidEmail}`,
      });
    }

    if (
      typeof delayBetweenEmails !== "number" ||
      isNaN(delayBetweenEmails) ||
      delayBetweenEmails < 0
    ) {
      return res.status(400).json({
        message: "delayBetweenEmails must be a non-negative number",
      });
    }

    if (
      typeof hourlyLimit !== "number" ||
      isNaN(hourlyLimit) ||
      hourlyLimit <= 0
    ) {
      return res.status(400).json({
        message: "hourlyLimit must be greater than 0",
      });
    }

    if (!startTime || isNaN(Date.parse(startTime))) {
      return res.status(400).json({
        message: "Invalid or missing startTime",
      });
    }

    // ---------------- SERVICE CALL ----------------

    const job = await scheduleEmailService({
      subject: subject.trim(),
      body: body.trim(),
      emails,
      startTime,
      delayBetweenEmails,
      hourlyLimit,
      userId: "7e7f34d4-321e-434d-a264-5137f5e9a604", // later from auth
    });

    res.json({
      message: "Email scheduled successfully",
      jobId: job.id,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to schedule email",
    });
  }
};

export const getScheduledEmails = async (req: Request, res: Response) => {
  try {
    const jobs = await prisma.emailJob.findMany({
      include: {
        recipients: true,
      },
      orderBy: {
        createdAt: "desc",
      },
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
      status: "scheduled",
      createdAt: job.createdAt,
    }));

    res.json(formatted);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch scheduled emails",
    });
  }
};

export const getSentEmails = async (req: Request, res: Response) => {
  try {
    const jobs = await prisma.emailJob.findMany({
      include: {
        recipients: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const sentEmails = jobs.flatMap((job) =>
      job.recipients
        .filter((r) => r.status === "sent")
        .map((r) => ({
          id: `${job.id}-${r.email}`,
          to: r.email,
          subject: job.subject,
          preview: job.body,
          time: r.sentAt
            ? new Date(r.sentAt).toLocaleString()
            : "—",
        }))
    );

    res.json(sentEmails);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to fetch sent emails",
    });
  }
};
