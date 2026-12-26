import { assetRepository } from "../repositories/asset.repository.js";
import {
  uploadPdf as uploadPdfToCloudinary,
  deleteCloudinaryFile,
} from "./cloudinary.service.js";
import { aiQueue } from "../config/ai.queue.js";
import { aiService } from "./ai.service.js";
import { httpError } from "../utils/http-error.js";

function extractYoutubeVideoId(value) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.replace(/^www\./, "");

    let videoId = null;

    if (hostname === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0];
    } else if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      if (url.pathname === "/watch") {
        videoId = url.searchParams.get("v");
      } else {
        const match = url.pathname.match(
          /^\/(shorts|embed|live)\/([a-zA-Z0-9_-]{11})/
        );

        videoId = match?.[2] || null;
      }
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(videoId || "")
      ? videoId
      : null;
  } catch {
    return null;
  }
}

export const assetService = {
  async createYoutube(userId, url) {
    const videoId = extractYoutubeVideoId(url);

    if (!videoId) {
      throw httpError(400, "Please provide a valid YouTube video URL.");
    }

    const normalizedUrl = `https://www.youtube.com/watch?v=${videoId}`;

    const asset = await assetRepository.create({
      userId,
      type: "YOUTUBE_LECTURE",
      status: "QUEUED",
      title: "YouTube Lecture",
      sourceUrl: normalizedUrl,
      metadata: {
        videoId,
      },
    });

    try {
      await aiQueue.add(
        "youtube-processing",
        {
          assetId: asset.id,
          userId,
          url: normalizedUrl,
        },
        {
          jobId: `youtube-${asset.id}`,
        }
      );
    } catch (error) {
      await assetRepository.update(asset.id, {
        status: "FAILED",
        errorMessage: "Unable to queue this lecture. Please try again.",
      });

      throw httpError(
        503,
        "Lecture processing is temporarily unavailable."
      );
    }

    return asset;
  },

  async uploadPdf(userId, file) {
    if (!file) {
      throw httpError(400, "Please select a PDF file.");
    }

    if (
      file.mimetype !== "application/pdf" ||
      !file.originalname.toLowerCase().endsWith(".pdf")
    ) {
      throw httpError(400, "Only PDF files are allowed.");
    }

    if (!file.buffer || file.size === 0) {
      throw httpError(400, "The uploaded PDF is empty or invalid.");
    }

    const uploaded = await uploadPdfToCloudinary(file.buffer, userId);

    let asset;

    try {
      asset = await assetRepository.create({
        userId,
        type: "PDF_DOCUMENT",
        status: "QUEUED",
        title: file.originalname.slice(0, 255),
        storageUrl: uploaded.url,
        storagePublicId: uploaded.publicId,
        mimeType: "application/pdf",
        sizeBytes: BigInt(file.size),
      });

      await aiQueue.add(
        "pdf-processing",
        {
          assetId: asset.id,
          userId,
          pdfUrl: uploaded.url,
        },
        {
          jobId: `pdf-${asset.id}`,
        }
      );

      return asset;
    } catch (error) {
      if (asset) {
        await assetRepository.update(asset.id, {
          status: "FAILED",
          errorMessage: "Unable to queue this PDF. Please try again.",
        }).catch(() => {});
      }

      await deleteCloudinaryFile(uploaded.publicId).catch(() => {});

      throw error.statusCode
        ? error
        : httpError(503, "PDF processing is temporarily unavailable.");
    }
  },

  async getAsset(userId, assetId) {
    const asset = await assetRepository.findOwned(assetId, userId);

    if (!asset) {
      throw httpError(404, "Study material not found.");
    }

    return asset;
  },

  async listAssets(userId, type) {
    return assetRepository.listByUser(userId, type);
  },

  async deleteAsset(userId, assetId) {
    const asset = await this.getAsset(userId, assetId);

    // Delete the database record first.
    // Cloudinary cleanup is best-effort to avoid losing the asset record
    // if the cloud provider is temporarily unavailable.
    await assetRepository.delete(asset.id);

    // Also remove the AI service's index for this asset (best-effort).
    await aiService.deleteAsset(asset.id).catch((error) => {
      console.error("[AI] Asset cleanup failed:", asset.id, error.message);
    });

    if (asset.storagePublicId) {
      await deleteCloudinaryFile(asset.storagePublicId).catch((error) => {
        console.error(
          "[Cloudinary] Asset cleanup failed:",
          asset.storagePublicId,
          error.message
        );
      });
    }

    return {
      message: "Study material deleted successfully.",
    };
  },
};