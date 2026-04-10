import mongoose from "mongoose";

const OtpRecordSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true, index: true },
  otpHash: { type: String, required: true },
  purpose: { type: String, enum: ["registration", "passwordreset"], required: true },
  isUsed: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true },
  ipAddress: String,
  userAgent: String,
  createdAt: { type: Date, default: Date.now },
});

// TTL index to automatically delete records after expiration
OtpRecordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("OtpRecord", OtpRecordSchema);
