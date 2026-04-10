import express from "express";
import { getAllApplications, getApplication, changeStatus, generateToken } from "../controllers/officerController.js";
import { requireOfficer } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireOfficer);

router.get("/applications", getAllApplications);
router.get("/applications/:id", getApplication);
router.patch("/applications/:id/status", changeStatus);
router.post("/tokens/generate", generateToken);

export default router;
