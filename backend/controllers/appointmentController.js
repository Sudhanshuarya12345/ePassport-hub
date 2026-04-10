import Appointment from "../models/Appointment.js";
import Application from "../models/Application.js";
import ApiError from "../utils/apiError.js";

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

    if (!slots.includes(timeSlot)) {
      throw new ApiError("Selected time slot is not available.", 400);
    }

    const application = await Application.findOne({ _id: applicationId, userId: req.user._id });
    if (!application) {
      throw new ApiError("Application not found.", 404);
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
