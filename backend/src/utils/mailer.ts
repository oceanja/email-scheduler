import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  // Fail fast instead of hanging if the host blocks outbound SMTP.
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 20000,
});
