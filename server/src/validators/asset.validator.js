import { z } from "zod";

export const youtubeSchema = z.object({
  url: z.string().trim().url().max(2048),
});

export const assetQuerySchema = z.object({
  type: z
    .enum(["YOUTUBE_LECTURE", "PDF_DOCUMENT", "TOPIC_NOTES"])
    .optional(),
});