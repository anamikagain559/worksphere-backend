import nodemailer from "nodemailer";
import { envVars } from "../config/env";

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

export const sendEmail = async ({ to, subject, html }: SendEmailOptions) => {
  if (!envVars.SMTP_USER || !envVars.SMTP_PASS) {
    console.log(`[Email Mock] To: ${to} | Subject: ${subject}`);
    return { mocked: true };
  }

  const transporter = nodemailer.createTransport({
    host: envVars.SMTP_HOST,
    port: Number(envVars.SMTP_PORT),
    secure: Number(envVars.SMTP_PORT) === 465,
    auth: {
      user: envVars.SMTP_USER,
      pass: envVars.SMTP_PASS,
    },
  });

  return transporter.sendMail({
    from: envVars.SMTP_FROM,
    to,
    subject,
    html,
  });
};
