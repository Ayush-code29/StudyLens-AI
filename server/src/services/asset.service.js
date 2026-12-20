import { assetRepository } from "../repositories/asset.repository.js";
import { uploadPdf, deleteCloudinaryFile } from "./cloudinary.service.js";
import { aiQueue } from "../config/ai.queue.js";
import { httpError } from "../utils/http-error.js";

const YOUTUBE_REGEX =
  /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|shorts\/|embed\/)|youtu\.be\/)[\w-]{11}/;

export const assetService = {
  async createYoutube(userId, url) {
    if (!YOUTUBE_REGEX.test(url)) {
      throw httpError(400, "Please provide a valid YouTube URL.");
    }

    const asset = await assetRepository.create({
      userId,
      type: "YOUTUBE_LECTURE",
      status: "QUEUED",
      title: "YouTube Lecture",
      sourceUrl: url,
    });

    try {
      await aiQueue.add(
        "youtube-processing",
        { assetId: asset.id, userId, url },
        { jobId: `youtube-${asset.id}` }
      );
    } catch (error) {
      await assetRepository.update(asset.id, {
        status: "FAILED",
        errorMessage: "Unable to queue this lecture. Please try again.",
      });
      throw httpError(503, "Lecture processing is temporarily unavailable.");
    }

    return asset;
  },

  async uploadPdf(userId, file) {
    if (!file) throw httpError(400, "Please select a PDF file.");

    const uploaded = await uploadPdf(file.buffer, userId);

    try {
      const asset = await assetRepository.create({
        userId,
        type: "PDF_DOCUMENT",
        status: "QUEUED",
        title: file.originalname.slice(0, 255),
        storageUrl: uploaded.url,
        storagePublicId: uploaded.publicId,
        mimeType: file.mimetype,
        sizeBytes: BigInt(file.size),
      });

      try {
        await aiQueue.add(
          "pdf-processing",
          {
            assetId: asset.id,
            userId,
            pdfUrl: uploaded.url,
          },
          { jobId: `pdf-${asset.id}` }
        );
      } catch (error) {
        await assetRepository.update(asset.id, {
          status: "FAILED",
          errorMessage: "Unable to queue this PDF. Please try again.",
        });
        throw httpError(503, "PDF processing is temporarily unavailable.");
      }

      return asset;
    } catch (error) {
      await deleteCloudinaryFile(uploaded.publicId).catch(() => {});
      throw error;
    }
  },

  async getAsset(userId, assetId) {
    const asset = await assetRepository.findOwned(assetId, userId);

    if (!asset) throw httpError(404, "Study material not found.");

    return asset;
  },

  async listAssets(userId, type) {
    return assetRepository.listByUser(userId, type);
  },

  async deleteAsset(userId, assetId) {
    const asset = await this.getAsset(userId, assetId);

    if (asset.storagePublicId) {
      await deleteCloudinaryFile(asset.storagePublicId).catch(() => {});
    }

    await assetRepository.delete(asset.id);

    return { message: "Study material deleted successfully." };
  },
};