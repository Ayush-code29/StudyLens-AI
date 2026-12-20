
import { v2 as cloudinary } from "cloudinary";
import { env, assertCloudinaryConfigured } from "./env.js";

let configured = false;

export function getCloudinary() {
  if (!configured) {
    assertCloudinaryConfigured();

    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true
    });

    configured = true;
  }

  return cloudinary;
}
