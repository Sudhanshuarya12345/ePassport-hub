import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { exportPdf } from "../controllers/exportController.js";

const router = express.Router();

router.use(protect);
router.get("/pdf", exportPdf);

export default router;
