import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    applicationNumber: { 
      type: String, 
      unique: true, 
      index: true,
      sparse: true // sparse to allow older drafts to not block unique index before save
    },
    personalDetails: {
      fullName: { type: String, default: "" },
      dateOfBirth: { type: String, default: "" },
      phone: { type: String, default: "" },
      nationality: { type: String, default: "" },
    },
    addressDetails: {
      addressLine1: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      postalCode: { type: String, default: "" },
      country: { type: String, default: "" },
    },
    familyDetails: {
      fatherName: { type: String, default: "" },
      motherName: { type: String, default: "" },
      spouseName: { type: String, default: "" },
      maritalStatus: { type: String, default: "" },
    },
    identityDetails: {
      nationalId: { type: String, default: "" },
      occupation: { type: String, default: "" },
      emergencyContact: { type: String, default: "" },
    },
    status: {
      type: String,
      enum: ["Pending", "Submitted", "Under Review", "Approved", "Rejected", "documentissue", "dispatched"],
      default: "Pending",
      index: true
    },
    statusHistory: [{
      status: String,
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      changedAt: { type: Date, default: Date.now },
      reason: String,
      note: String
    }],
    
    // Review
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewStartedAt: Date,
    reviewCompletedAt: Date,
    
    // Issues
    rejectionReason: String,
    documentFlags: [{
      docType: String,
      issue: String,
      flaggedAt: Date,
      flaggedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      resolvedAt: Date
    }],
    
    // Dispatch
    dispatchedAt: Date,
    trackingNumber: String,

    documents: [{
      type: { type: String },  // e.g., "photo", "idproof", "addressproof"
      fileName: String,
      filePath: String,
      uploadedAt: Date,
      verified: Boolean,
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      verifiedAt: Date
    }],
    
    // Reminders
    lastReminderSentAt: Date,

    currentStep: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
    },
    lastSavedAt: {
      type: Date,
      default: Date.now,
    },
    submittedAt: Date,
  },
  { timestamps: true, versionKey: false }
);

// Generate application number
applicationSchema.pre("save", async function(next) {
  if (this.status === "Submitted" && !this.applicationNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model("Application").countDocuments({
      createdAt: { $gte: new Date(`${year}-01-01`) }
    });
    this.applicationNumber = `PF-${year}-${String(count + 1).padStart(6, "0")}`;
  }
  next();
});

const Application = mongoose.model("Application", applicationSchema);
export default Application;
