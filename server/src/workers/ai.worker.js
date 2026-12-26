import { Worker, UnrecoverableError } from "bullmq";

import { bullRedisConnection } from "../config/redis-options.js";
import { AI_QUEUE_NAME } from "../config/ai.queue.js";

import { prisma } from "../config/db.js";
import { aiService } from "../services/ai.service.js";
import { usageService } from "../services/usage.service.js";

async function processJob(job) {
  const { assetId } = job.data;

  const asset = await prisma.studyAsset.findUnique({
    where: { id: assetId },
  });

  if (!asset) {
    throw new Error("Study material no longer exists.");
  }

  await prisma.studyAsset.update({
    where: { id: assetId },
    data: {
      status: "PROCESSING",
      errorMessage: null,
    },
  });

  try {
    let result;

    switch (job.name) {
      case "youtube-processing": {
        result = await aiService.processYoutube({
          assetId,
          url: job.data.url,
        });

        if (
          typeof result.transcript !== "string" ||
          typeof result.summary !== "string" ||
          !result.transcript.trim() ||
          !result.summary.trim()
        ) {
          throw new Error(
            "AI service returned incomplete YouTube results."
          );
        }

        break;
      }

      case "pdf-processing": {
        result = await aiService.processPdf({
          assetId,
          pdfUrl: job.data.pdfUrl,
        });

        if (
          typeof result.extractedText !== "string" ||
          typeof result.summary !== "string" ||
          !result.extractedText.trim() ||
          !result.summary.trim()
        ) {
          throw new Error(
            "AI service returned incomplete PDF results."
          );
        }

        const pageCount = Number(result.metadata?.pageCount);

        if (!Number.isInteger(pageCount) || pageCount < 1) {
          throw new Error(
            "AI service returned an invalid PDF page count."
          );
        }

        if (pageCount > 100) {
          throw new Error(
            "PDF cannot contain more than 100 pages."
          );
        }

        break;
      }

      default:
        throw new Error(`Unsupported AI job: ${job.name}`);
    }

    await prisma.studyAsset.update({
      where: { id: assetId },
      data: {
        status: "COMPLETED",
        title: result.title?.slice(0, 255) || asset.title,
        extractedText:
          result.transcript || result.extractedText || null,
        summary: result.summary,
        metadata: result.metadata || {},
        errorMessage: null,
      },
    });

    return {
      assetId,
      status: "COMPLETED",
    };
  } catch (error) {
    const maxAttempts = job.opts.attempts || 1;
    // 422 = the input itself is invalid, so retrying cannot help.
    const permanent = error.statusCode === 422;
    const isLastAttempt =
      permanent || job.attemptsMade + 1 >= maxAttempts;

    if (isLastAttempt) {
      await prisma.studyAsset.update({
        where: { id: assetId },
        data: {
          status: "FAILED",
          errorMessage:
            error.message?.slice(0, 2000) ||
            "Processing failed. Please try again.",
        },
      }).catch((dbError) => {
        console.error(
          "[AI Worker] Failed to update asset status:",
          dbError.message
        );
      });

      // Failed processing should not count against the plan limit.
      await usageService
        .refundMonthly(
          asset.userId,
          job.name === "pdf-processing" ? "PDF_AI" : "YOUTUBE_LECTURE"
        )
        .catch(console.error);
    }

    throw permanent ? new UnrecoverableError(error.message) : error;
  }
}

export const aiWorker = new Worker(
  AI_QUEUE_NAME,
  processJob,
  {
    connection: bullRedisConnection,
    concurrency: 3,
  }
);

aiWorker.on("completed", (job) => {
  console.log(`[AI Worker] Job ${job.id} completed.`);
});

aiWorker.on("failed", (job, error) => {
  console.error(
    `[AI Worker] Job ${job?.id} failed:`,
    error.message
  );
});

aiWorker.on("error", (error) => {
  console.error("[AI Worker] Worker error:", error);
});