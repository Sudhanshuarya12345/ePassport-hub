import mongoose from "mongoose";
import ApplicationCounter from "./ApplicationCounter.js";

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

const APPLICATION_NUMBER_PAD = 6;

const buildApplicationNumber = (year, sequence) => {
  return `PF-${year}-${String(sequence).padStart(APPLICATION_NUMBER_PAD, "0")}`;
};

const getCounterKey = (year) => `application-number-${year}`;

const getNextSequenceForYear = async (year) => {
  const key = getCounterKey(year);
  const counter = await ApplicationCounter.findOneAndUpdate(
    { key },
    {
      $inc: { sequence: 1 },
      $setOnInsert: { key, sequence: 0 },
    },
    { new: true, upsert: true }
  );

  return counter.sequence;
};

const syncCounterToLatestExisting = async (ApplicationModel, year) => {
  const latestForYear = await ApplicationModel.findOne({
    applicationNumber: new RegExp(`^PF-${year}-\\d{${APPLICATION_NUMBER_PAD}}$`),
  })
    .sort({ applicationNumber: -1 })
    .select("applicationNumber");

  if (!latestForYear?.applicationNumber) {
    return;
  }

  const parts = latestForYear.applicationNumber.split("-");
  const latestSequence = Number(parts[2]);

  if (!Number.isFinite(latestSequence)) {
    return;
  }

  await ApplicationCounter.findOneAndUpdate(
    { key: getCounterKey(year) },
    { $max: { sequence: latestSequence }, $setOnInsert: { key: getCounterKey(year) } },
    { new: true, upsert: true }
  );
};

// Generate application number
applicationSchema.pre("save", async function(next) {
  try {
    if (this.status === "Submitted" && !this.applicationNumber) {
      const ApplicationModel = mongoose.model("Application");
      const year = new Date().getFullYear();

      let sequence = await getNextSequenceForYear(year);
      let candidateNumber = buildApplicationNumber(year, sequence);

      const alreadyExists = await ApplicationModel.exists({ applicationNumber: candidateNumber });
      if (alreadyExists) {
        // Handles historical data where old app numbers already exist but counter was not initialized.
        await syncCounterToLatestExisting(ApplicationModel, year);
        sequence = await getNextSequenceForYear(year);
        candidateNumber = buildApplicationNumber(year, sequence);
      }

      this.applicationNumber = candidateNumber;
    }

    next();
  } catch (error) {
    next(error);
  }
});

const Application = mongoose.model("Application", applicationSchema);
export default Application;
