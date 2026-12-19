import { Queue } from "bullmq";
import { bullRedisConnection } from "./redis-options.js";

export const EMAIL_QUEUE_NAME = "studylens-email";

export const emailQueue = new Queue(EMAIL_QUEUE_NAME, {
  connection: bullRedisConnection,

  defaultJobOptions: {
    attempts: 5,

    backoff: {
      type: "exponential",
      delay: 3000
    },

    removeOnComplete: {
      count: 1000
    },

    removeOnFail: {
      count: 5000
    }
  }
});