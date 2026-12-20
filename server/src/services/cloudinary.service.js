import { Readable } from "node:stream";
import cloudinary from "../config/cloudinary.js";
import { assertCloudinaryConfigured } from "../config/env.js";
import { httpError } from "../utils/http-error.js";

export function uploadPdf(buffer, userId) {
  assertCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "studylens/pdfs",
        resource_type: "raw",
        format: "pdf",
        public_id: `${userId}/${crypto.randomUUID()}`,
        overwrite: false,
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(httpError(500, "PDF upload failed."));

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          bytes: result.bytes,
          format: result.format,
        });
      }
    );

    Readable.from(buffer).pipe(stream);
  });
}

export async function deleteCloudinaryFile(publicId) {
  if (!publicId) return;

  assertCloudinaryConfigured();

  return cloudinary.uploader.destroy(publicId, {
    resource_type: "raw",
  });
}