import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
      unique: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
    },
    center: {
      type: String,
      required: true,
      default: "City Passport Seva Kendra",
    },
  },
  { timestamps: true, versionKey: false }
);

const Appointment = mongoose.model("Appointment", appointmentSchema);
export default Appointment;
