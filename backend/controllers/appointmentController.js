import Appointment from "../models/Appointment.js";
import Application from "../models/Application.js";
import ApiError from "../utils/apiError.js";

const APPOINTMENT_LEAD_DAYS = 7;

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getMinimumAppointmentDate = () => {
  const now = new Date();
  const minDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + APPOINTMENT_LEAD_DAYS);
  return formatDateInput(minDate);
};

const slots = [
  "09:00 - 09:30",
  "10:00 - 10:30",
  "11:00 - 11:30",
  "13:00 - 13:30",
  "15:00 - 15:30",
];

export const getAvailableSlots = async (_req, res) => {
  res.status(200).json({
    success: true,
    data: slots,
  });
};

export const bookAppointment = async (req, res, next) => {
  try {
    const { applicationId, date, timeSlot, center } = req.body;

    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new ApiError("Date must be in YYYY-MM-DD format.", 400);
    }

    if (date < getMinimumAppointmentDate()) {
      throw new ApiError(`Preferred date must be at least ${APPOINTMENT_LEAD_DAYS} days from today.`, 400);
    }

    if (!slots.includes(timeSlot)) {
      throw new ApiError("Selected time slot is not available.", 400);
    }

    const application = await Application.findOne({ _id: applicationId, userId: req.user._id });
    if (!application) {
      throw new ApiError("Application not found.", 404);
    }

    if (application.status !== "Pending") {
      throw new ApiError("Application has already been submitted and appointment can no longer be changed.", 403);
    }

    const appointment = await Appointment.findOneAndUpdate(
      { applicationId },
      { date, timeSlot, center },
      { new: true, upsert: true, runValidators: true }
    );

    application.lastSavedAt = new Date();
    await application.save();

    res.status(200).json({
      success: true,
      message: "Appointment confirmed.",
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};
