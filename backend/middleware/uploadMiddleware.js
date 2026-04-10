import multer from "multer";

const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];

const fileFilter = (_req, file, cb) => {
  if (!allowedTypes.includes(file.mimetype)) {
    cb(new Error("Only JPG, PNG, and PDF files are allowed."), false);
    return;
  }
  cb(null, true);
};

const upload = multer({
  // Keep files in memory so we can push directly to cloud storage.
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: Number(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024,
  },
});

export default upload;
