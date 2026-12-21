import { emailWorker } from "./workers/email.worker.js";
import { aiWorker } from "./workers/ai.worker.js";

import { prisma } from "./config/db.js";
import { redis } from "./config/redis.js";

import { emailQueue } from "./config/email.queue.js";
import { aiQueue } from "./config/ai.queue.js";

console.log("StudyLens workers started.");

let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;
  console.log(`${signal}: shutting down workers...`);

  try {
    await Promise.all([
      emailWorker.close(),
      aiWorker.close(),
    ]);

    await Promise.all([
      emailQueue.close(),
      aiQueue.close(),
    ]);

    await redis.quit();
    await prisma.$disconnect();

    console.log("Workers shutdown completed.");
    process.exit(0);
  } catch (error) {
    console.error("Worker shutdown error:", error);
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));