import app from "./app.js";

import { env } from "./config/env.js";
import { prisma } from "./config/db.js";
import { redis } from "./config/redis.js";

import { emailQueue } from "./config/email.queue.js";
import { aiQueue } from "./config/ai.queue.js";

let server;
let shuttingDown = false;

async function start() {
  await prisma.$connect();
  console.log("Database connected.");

  await redis.ping();
  console.log("Redis connected.");

  await Promise.all([
    emailQueue.waitUntilReady(),
    aiQueue.waitUntilReady(),
  ]);

  console.log("BullMQ queues ready.");

  server = app.listen(env.PORT, () => {
    console.log(
      `StudyLens API running at http://localhost:${env.PORT}`
    );
  });
}

async function shutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;
  console.log(`${signal}: shutting down API...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await Promise.all([
      emailQueue.close(),
      aiQueue.close(),
    ]);

    await redis.quit();
    await prisma.$disconnect();

    console.log("API shutdown completed.");
    process.exit(0);
  } catch (error) {
    console.error("Shutdown error:", error);
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start().catch(async (error) => {
  console.error("API startup failed:", error);

  await Promise.allSettled([
    emailQueue.close(),
    aiQueue.close(),
    redis.quit(),
    prisma.$disconnect(),
  ]);

  process.exit(1);
});