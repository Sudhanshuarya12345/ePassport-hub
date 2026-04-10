import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import { getDocuments, uploadDocument } from "../controllers/documentController.js";

const router = express.Router();

router.use(protect);
router.post("/upload", upload.single("file"), uploadDocument);
router.get("/:applicationId", getDocuments);

export default router;
