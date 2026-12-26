import { v2 as cloudinary } from "cloudinary";
import env from "../config/env.js";
import AppError from "../utils/AppError.js";

let configured = false;

function ensureConfigured() {
  if (configured) return;
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    throw new AppError(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET.",
      503
    );
  }
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
  configured = true;
}

/** Uploads an in-memory Multer file buffer to Cloudinary. */
export function uploadBuffer(buffer, { folder } = {}) {
  ensureConfigured();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: folder || env.cloudinary.folder,
        resource_type: "image",
        transformation: [{ width: 1200, height: 1200, crop: "limit" }, { quality: "auto" }],
      },
      (error, result) => {
        if (error) return reject(new AppError(`Cloudinary upload failed: ${error.message}`, 502));
        return resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

export async function uploadMany(files = [], { folder } = {}) {
  if (!files.length) return [];
  return Promise.all(files.map((f) => uploadBuffer(f.buffer, { folder })));
}

export async function destroyImage(publicId) {
  if (!publicId) return;
  ensureConfigured();
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn("[cloudinary] failed to delete", publicId, err.message);
  }
}

/** Validates that Cloudinary credentials look usable without performing an upload. */
export function isConfigured() {
  return Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
}

export default { uploadBuffer, uploadMany, destroyImage, isConfigured };
