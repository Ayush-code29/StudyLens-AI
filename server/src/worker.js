import { emailWorker } from "./workers/email.worker.js";

import { prisma } from "./config/db.js";
import { redis } from "./config/redis.js";
import { emailQueue } from "./config/email.queue.js";

console.log("StudyLens email worker started");

async function shutdown(signal) {
  console.log(`${signal}: shutting down worker`);

  await emailWorker.close();
  await emailQueue.close();

  await redis.quit();
  await prisma.$disconnect();

  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));