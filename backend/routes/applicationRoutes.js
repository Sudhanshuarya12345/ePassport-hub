import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  createApplication,
  getApplicationById,
  listApplications,
  saveStep,
  submitApplication,
} from "../controllers/applicationController.js";
import { saveStepSchema, submitSchema } from "../utils/validationSchemas.js";

const router = express.Router();

router.use(protect);
router.get("/mine", listApplications);
router.post("/create", createApplication);
router.get("/:id", getApplicationById);
router.post("/save-step", validateRequest(saveStepSchema), saveStep);
router.post("/submit", validateRequest(submitSchema), submitApplication);

export default router;
