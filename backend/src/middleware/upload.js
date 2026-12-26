import multer from "multer";
import env from "../config/env.js";
import AppError from "../utils/AppError.js";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

// Keep uploads in memory; they are streamed straight to Cloudinary.
const storage = multer.memoryStorage();

export const uploadImages = multer({
  storage,
  limits: {
    fileSize: env.cloudinary.maxImageSizeMb * 1024 * 1024,
    files: 5,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED.includes(file.mimetype)) {
      return cb(new AppError("Only JPEG, PNG and WebP images are allowed", 415));
    }
    return cb(null, true);
  },
});

export default uploadImages;
