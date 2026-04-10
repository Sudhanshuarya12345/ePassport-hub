import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import validateRequest from "../middleware/validateRequest.js";
import {
  getAvailableSlots,
  bookAppointment,
} from "../controllers/appointmentController.js";
import { bookAppointmentSchema } from "../utils/validationSchemas.js";

const router = express.Router();

router.use(protect);
router.get("/slots", getAvailableSlots);
router.post("/book", validateRequest(bookAppointmentSchema), bookAppointment);

export default router;
