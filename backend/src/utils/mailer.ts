import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});


export async function sendEmail({
  to,
  subject,
  body,
}: {
  to: string;
  subject: string;
  body: string;
}) {
  const info = await transporter.sendMail({
    from: `"ReachInbox" <${process.env.SMTP_USER}>`,
    to,
    subject,
    text: body,
  });

  console.log(" Email sent:", to);
  console.log(" Preview URL:", nodemailer.getTestMessageUrl(info));

  return info;
}

