import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
      index: true,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["photo", "idProof", "addressProof", "birthCertificate", "other"],
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

const Document = mongoose.model("Document", documentSchema);
export default Document;
