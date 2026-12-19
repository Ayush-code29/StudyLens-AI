import { Worker } from "bullmq";
import nodemailer from "nodemailer";

import {
  env,
  assertSmtpConfigured
} from "../config/env.js";

import {
  bullRedisConnection
} from "../config/redis-options.js";

import {
  EMAIL_QUEUE_NAME
} from "../config/email.queue.js";

assertSmtpConfigured();

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE,

  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS
  }
});

export const emailWorker = new Worker(
  EMAIL_QUEUE_NAME,

  async job => {
    const {
      to,
      subject,
      text,
      html
    } = job.data;

    await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      text,
      html
    });

    return {
      delivered: true
    };
  },

  {
    connection: bullRedisConnection,
    concurrency: 5
  }
);

emailWorker.on("completed", job => {
  console.log(`Email job ${job.id} completed`);
});

emailWorker.on("failed", (job, error) => {
  console.error(
    `Email job ${job?.id} failed:`,
    error.message
  );
});

emailWorker.on("error", error => {
  console.error("Email worker error:", error);
});