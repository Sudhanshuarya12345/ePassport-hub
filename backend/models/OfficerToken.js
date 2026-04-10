import mongoose from "mongoose";

const OfficerTokenSchema = new mongoose.Schema({
  token: { type: String, unique: true, required: true },
  tokenHash: { type: String, required: true },  // bcrypt hash for verification
  isUsed: { type: Boolean, default: false },
  usedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  usedAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdByRole: { type: String, enum: ["officer", "superadmin"] },
  expiresAt: { type: Date, required: true },
  revokedAt: Date,
  revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now }
});

OfficerTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("OfficerToken", OfficerTokenSchema);
