import mongoose from "mongoose";

const AuditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    enum: [
      "loginsuccess",
      "loginfailure",
      "logout",
      "registeruser",
      "registerofficer",
      "accountblocked",
      "accountunblocked",
      "rolepromoted",
      "roledemoted",
      "applicationstatuschanged",
      "officertokengenerated",
      "officertokenrevoked",
      "passwordchanged",
      "passwordresetrequested"
    ],
    required: true,
    index: true
  },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  targetApplication: { type: mongoose.Schema.Types.ObjectId, ref: "Application" },
  metadata: mongoose.Schema.Types.Mixed,
  ipAddress: String,
  userAgent: String,
  timestamp: { type: Date, default: Date.now, index: true }
});

// Append-only enforcement (create index to prevent updates)
AuditLogSchema.pre("save", function(next) {
  if (!this.isNew) {
    return next(new Error("Audit logs cannot be modified"));
  }
  next();
});

export default mongoose.model("AuditLog", AuditLogSchema);
