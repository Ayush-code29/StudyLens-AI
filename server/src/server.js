
import { app } from "./app.js";

import { env } from "./config/env.js";
import { prisma } from "./config/db.js";
import { redis } from "./config/redis.js";

import { emailQueue } from "./config/email.queue.js";
import { aiQueue } from "./config/ai.queue.js";

let server;
let shuttingDown = false;

async function start() {
  await prisma.$connect();
  await redis.ping();

  await Promise.all([
    emailQueue.waitUntilReady(),
    aiQueue.waitUntilReady()
  ]);

  server = app.listen(env.PORT, () => {
    console.log(
      `StudyLens API running at http://localhost:${env.PORT}`
    );
  });
}

async function shutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log(`${signal}: shutting down API`);

  if (server) {
    await new Promise(resolve => server.close(resolve));
  }

  await Promise.all([
    emailQueue.close(),
    aiQueue.close()
  ]);

  await redis.quit();
  await prisma.$disconnect();

  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start().catch(async error => {
  console.error("API startup failed:", error);

  await prisma.$disconnect();

  process.exit(1);
});
