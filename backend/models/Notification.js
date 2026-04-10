import mongoose from "mongoose";

const NotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: {
    type: String,
    enum: [
      "applicationsubmitted",
      "applicationunderreview",
      "documentissue",
      "applicationapproved",
      "applicationrejected",
      "applicationdispatched",
      "accountblocked",
      "accountunblocked",
      "staleapplicationreminder",
      "officeridexpiring",
      "officerregisteredwithyourid"
    ],
    required: true
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  applicationId: { type: mongoose.Schema.Types.ObjectId, ref: "Application" },
  metadata: mongoose.Schema.Types.Mixed,
  isRead: { type: Boolean, default: false },
  readAt: Date,
  emailSent: { type: Boolean, default: false },
  emailSentAt: Date,
  emailError: String,
  createdAt: { type: Date, default: Date.now, index: true }
});

// Compound index for efficient queries
NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export default mongoose.model("Notification", NotificationSchema);
