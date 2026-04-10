import mongoose from "mongoose";

const RegistrationAttemptSchema = new mongoose.Schema({
  email: { type: String, required: true, index: true },
  ipAddress: { type: String, index: true },
  deviceFingerprint: String,
  otpRequestCount: { type: Number, default: 0 },
  otpFailureCount: { type: Number, default: 0 },
  officerIdRegAttempts: { type: Number, default: 0 },
  lastAttemptAt: { type: Date, default: Date.now },
  windowStartedAt: { type: Date, default: Date.now },
});

export default mongoose.model("RegistrationAttempt", RegistrationAttemptSchema);
