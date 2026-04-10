import { v2 as cloudinary } from "cloudinary";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, "../uploads");

const normalizeCloudName = (rawValue) => {
  if (!rawValue) return "";

  const value = String(rawValue).trim();

  // Accept values like 'https://res.cloudinary.com/<cloud_name>' and extract the cloud name.
  if (value.includes("cloudinary.com")) {
    const match = value.match(/cloudinary\.com\/([^/?#]+)/i);
    if (match?.[1]) return match[1].trim();
  }

  // Remove protocol if user pasted a URL-like value.
  return value.replace(/^https?:\/\//i, "").replace(/\/.*/, "").trim();
};

const getCloudinaryConfig = () => {
  const cloudName = normalizeCloudName(process.env.CLOUDINARY_CLOUD_NAME);
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();

  if (cloudinaryUrl) {
    return { cloudinaryUrl };
  }

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  return { cloudName, apiKey, apiSecret };
};

const isCloudinaryConfigured = () =>
  Boolean(getCloudinaryConfig());

const configureCloudinary = () => {
  const config = getCloudinaryConfig();
  if (!config) {
    throw new Error("Cloudinary is not configured.");
  }

  if (config.cloudinaryUrl) {
    cloudinary.config({
      cloudinary_url: config.cloudinaryUrl,
      secure: true,
    });
    return;
  }

  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });
};

const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const resourceType = file.mimetype === "application/pdf" ? "raw" : "image";
    const folder = process.env.CLOUDINARY_FOLDER || "passflow-documents";

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        use_filename: false,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(result?.secure_url);
      }
    );

    stream.end(file.buffer);
  });

const uploadToLocalDisk = async (file) => {
  await fs.mkdir(uploadsDir, { recursive: true });

  const ext = path.extname(file.originalname || "") || ".bin";
  const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
  const fullPath = path.join(uploadsDir, safeName);

  await fs.writeFile(fullPath, file.buffer);
  return `/uploads/${safeName}`;
};

export const storeUploadedFile = async (file) => {
  const isProduction = process.env.NODE_ENV === "production";

  if (!isCloudinaryConfigured()) {
    if (isProduction) {
      throw new Error("Cloudinary is not configured.");
    }
    return uploadToLocalDisk(file);
  }

  try {
    configureCloudinary();
    return await uploadToCloudinary(file);
  } catch (error) {
    if (isProduction) {
      throw error;
    }
    return uploadToLocalDisk(file);
  }
};

export { isCloudinaryConfigured };
