import prisma from "../../db/prisma.js";
import { emailQueue } from "../../queue/email.queue.js";

interface ScheduleEmailInput {
  subject: string;
  body: string;
  emails: string[];
  startTime: string;
  delayBetweenEmails: number;
  hourlyLimit: number;
  userEmail: string;
  userName: string | null;
}

export const scheduleEmailService = async (data: ScheduleEmailInput) => {
  const {
    subject,
    body,
    emails,
    startTime,
    delayBetweenEmails,
    hourlyLimit,
    userEmail,
    userName,
  } = data;

  // Ensure the sender exists (created on first use) so the EmailJob foreign
  // key is always valid — no hardcoded user id required.
  const user = await prisma.user.upsert({
    where: { email: userEmail },
    update: userName ? { name: userName } : {},
    create: { email: userEmail, name: userName },
  });

  const job = await prisma.emailJob.create({
    data: {
      subject,
      body,
      startTime: new Date(startTime),
      delayBetweenEmails,
      hourlyLimit,
      userId: user.id,
    },
  });

  const recipientsData = emails.map((email, index) => ({
    email,
    emailJobId: job.id,
    scheduledAt: new Date(
      new Date(startTime).getTime() + index * delayBetweenEmails * 1000
    ),
  }));

  await prisma.emailRecipient.createMany({
    data: recipientsData,
  });

  await emailQueue.add(
    "send-email",
    {
      emailJobId: job.id,
    },
    {
      delay: Math.max(new Date(startTime).getTime() - Date.now(), 0),
      removeOnComplete: true,
      attempts: 3,
    }
  );

  return job;
};
