import { Readable } from "node:stream";
import { randomUUID } from "node:crypto";

import { getCloudinary } from "../config/cloudinary.js";
import { httpError } from "../utils/http-error.js";

export function uploadPdf(buffer, userId) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw httpError(400, "Invalid PDF file.");
  }

  const cloudinary = getCloudinary();

  return new Promise((resolve, reject) => {
    const publicId = `${userId}/${randomUUID()}`;

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "studylens/pdfs",
        public_id: publicId,
        resource_type: "raw",
        format: "pdf",
        overwrite: false,
        use_filename: false,
        unique_filename: false,
      },
      (error, result) => {
        if (error) {
          return reject(
            httpError(502, "Unable to upload PDF to cloud storage.")
          );
        }

        if (!result) {
          return reject(
            httpError(502, "Cloudinary returned no upload result.")
          );
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          bytes: result.bytes,
          format: result.format,
        });
      }
    );

    uploadStream.on("error", () => {
      reject(httpError(502, "PDF upload stream failed."));
    });

    Readable.from(buffer).pipe(uploadStream);
  });
}

export async function deleteCloudinaryFile(publicId) {
  if (!publicId) return null;

  const cloudinary = getCloudinary();

  return cloudinary.uploader.destroy(publicId, {
    resource_type: "raw",
    invalidate: true,
  });
}