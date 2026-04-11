import express from "express";
import { login, register, sendOtp, getMe } from "../controllers/authController.js";
import validateRequest from "../middleware/validateRequest.js";
import { protect } from "../middleware/authMiddleware.js";
import {
	loginSchema,
	registerOfficerSchema,
	registerUserSchema,
	sendOtpSchema,
} from "../utils/validationSchemas.js";

const router = express.Router();

router.post("/send-otp", validateRequest(sendOtpSchema), sendOtp);
router.post("/register/user", validateRequest(registerUserSchema), register);
router.post("/register/officer", validateRequest(registerOfficerSchema), register);
router.post("/login/user", validateRequest(loginSchema), login);
router.post("/login/officer", validateRequest(loginSchema), login);
router.post("/logout", (req, res) => res.status(200).json({ success: true })); // mocked
router.get("/me", protect, getMe);

export default router;
