
import { Queue } from "bullmq";
import { bullRedisConnection } from "./redis-options.js";

export const AI_QUEUE_NAME = "studylens-ai";

export const aiQueue = new Queue(AI_QUEUE_NAME, {
  connection: bullRedisConnection,

  defaultJobOptions: {
    attempts: 3,

    backoff: {
      type: "exponential",
      delay: 5000
    },

    removeOnComplete: {
      count: 500
    },

    removeOnFail: {
      count: 2000
    }
  }
});
