import mongoose from "mongoose";

const RegistrationBlockSchema = new mongoose.Schema({
  identifier: { type: String, required: true, index: true }, // email or IP
  identifierType: { type: String, enum: ["email", "ip"], required: true },
  reason: { type: String, required: true },
  blockedAt: { type: Date, default: Date.now },
  blockedUntil: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
});

RegistrationBlockSchema.index({ blockedUntil: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("RegistrationBlock", RegistrationBlockSchema);
