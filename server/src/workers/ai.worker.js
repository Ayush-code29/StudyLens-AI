
import { Worker } from "bullmq";
import {
  AI_QUEUE_NAME
} from "../config/ai.queue.js";
import {
  bullRedisConnection
} from "../config/redis-options.js";

export const aiWorker = new Worker(
  AI_QUEUE_NAME,

  async job => {
    console.log(
      `AI job started: ${job.name} (${job.id})`
    );

    switch (job.name) {
      case "youtube-processing":
      case "pdf-processing":
      case "topic-processing":
        // Actual processing handlers are added in Part 5.
        throw new Error(
          `Processing handler not implemented yet: ${job.name}`
        );

      default:
        throw new Error(
          `Unknown AI job type: ${job.name}`
        );
    }
  },

  {
    connection: bullRedisConnection,
    concurrency: 3
  }
);

aiWorker.on("completed", job => {
  console.log(`AI job completed: ${job.id}`);
});

aiWorker.on("failed", (job, error) => {
  console.error(
    `AI job failed: ${job?.id}`,
    error.message
  );
});

aiWorker.on("error", error => {
  console.error("AI worker error:", error);
});
