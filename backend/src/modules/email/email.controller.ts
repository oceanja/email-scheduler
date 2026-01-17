import { Request, Response } from "express";
import prisma from "../../db/prisma.js";
import { scheduleEmailService } from "./email.service.js";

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
    const job = await scheduleEmailService({
      ...req.body,
      userId: "7e7f34d4-321e-434d-a264-5137f5e9a604", 
    });

    res.json({
      message: "Email scheduled successfully",
      jobId: job.id,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to schedule email",
      error,
    });
  }
};
