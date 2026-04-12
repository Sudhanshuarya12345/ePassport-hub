import Application from "../models/Application.js";
import Document from "../models/Document.js";
import Appointment from "../models/Appointment.js";
import ApiError from "../utils/apiError.js";

const requiredChecks = (application) => {
  const hasPersonal = Boolean(
    application.personalDetails?.fullName &&
      application.personalDetails?.dateOfBirth &&
      application.personalDetails?.phone
  );

  const hasAddress = Boolean(
    application.addressDetails?.addressLine1 &&
      application.addressDetails?.city &&
      application.addressDetails?.postalCode
  );

  const hasFamily = Boolean(
    application.familyDetails?.fatherName &&
      application.familyDetails?.motherName
  );

  const hasIdentity = Boolean(
    application.identityDetails?.nationalId &&
      application.identityDetails?.occupation
  );

  return { hasPersonal, hasAddress, hasFamily, hasIdentity };
};

export const createApplication = async (req, res, next) => {
  try {
    const application = await Application.create({
      userId: req.user._id,
      status: "Pending",
      currentStep: 1,
      lastSavedAt: new Date(),
    });

    res.status(201).json({
      success: true,
      message: "Application created.",
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

export const getApplicationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const application = await Application.findOne({ _id: id, userId: req.user._id });

    if (!application) {
      throw new ApiError("Application not found.", 404);
    }

    const documents = await Document.find({ applicationId: id }).sort({ uploadedAt: -1 });
    const appointment = await Appointment.findOne({ applicationId: id });

    res.status(200).json({
      success: true,
      data: {
        application,
        documents,
        appointment,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const listApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ userId: req.user._id }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      data: applications,
    });
  } catch (error) {
    next(error);
  }
};

export const saveStep = async (req, res, next) => {
  try {
    const { applicationId, step, payload } = req.body;
    const application = await Application.findOne({ _id: applicationId, userId: req.user._id });

    if (!application) {
      throw new ApiError("Application not found.", 404);
    }

    if (application.status !== "Pending") {
      throw new ApiError("Application has already been submitted and can no longer be edited.", 403);
    }

    if (step === 1) {
      if (!payload.fullName || !payload.dateOfBirth || !payload.phone || !payload.nationality) {
        throw new ApiError("Step 1 requires full name, date of birth, phone, and nationality.", 400);
      }
    }

    if (step === 2) {
      if (!payload.addressLine1 || !payload.city || !payload.state || !payload.postalCode || !payload.country) {
        throw new ApiError("Step 2 requires full address details.", 400);
      }
    }

    if (step === 3) {
      if (!payload.fatherName || !payload.motherName || !payload.maritalStatus) {
        throw new ApiError("Step 3 requires father's name, mother's name, and marital status.", 400);
      }
    }

    if (step === 4) {
      if (!payload.nationalId || !payload.occupation || !payload.emergencyContact) {
        throw new ApiError("Step 4 requires identity and emergency contact details.", 400);
      }
    }

    if (step === 1) application.personalDetails = { ...application.personalDetails, ...payload };
    if (step === 2) application.addressDetails = { ...application.addressDetails, ...payload };
    if (step === 3) application.familyDetails = { ...application.familyDetails, ...payload };
    if (step === 4) application.identityDetails = { ...application.identityDetails, ...payload };
    if (step === 5) application.currentStep = 5;

    application.currentStep = Math.max(application.currentStep, step);
    application.lastSavedAt = new Date();

    await application.save();

    res.status(200).json({
      success: true,
      message: "Step saved successfully.",
      data: {
        applicationId: application._id,
        currentStep: application.currentStep,
        lastSavedAt: application.lastSavedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const submitApplication = async (req, res, next) => {
  try {
    const { applicationId } = req.body;
    const application = await Application.findOne({ _id: applicationId, userId: req.user._id });

    if (!application) {
      throw new ApiError("Application not found.", 404);
    }

    if (application.status !== "Pending") {
      throw new ApiError("Application has already been submitted.", 409);
    }

    const docsCount = await Document.countDocuments({ applicationId });
    const appointment = await Appointment.findOne({ applicationId });
    const checks = requiredChecks(application);

    if (!checks.hasPersonal || !checks.hasAddress || !checks.hasFamily || !checks.hasIdentity) {
      throw new ApiError("Please complete all form steps before submission.", 400);
    }

    if (docsCount < 2) {
      throw new ApiError("Please upload the required documents before submission.", 400);
    }

    if (!appointment) {
      throw new ApiError("Please book an appointment before submission.", 400);
    }

    application.status = "Submitted";
    application.currentStep = 5;
    application.lastSavedAt = new Date();

    try {
      await application.save();
    } catch (saveError) {
      // Defense in depth: if a legacy numbering collision happens, regenerate once and retry.
      if (saveError?.code === 11000 && saveError?.keyPattern?.applicationNumber) {
        application.applicationNumber = undefined;
        await application.save();
      } else {
        throw saveError;
      }
    }

    res.status(200).json({
      success: true,
      message: "Application submitted successfully.",
      data: application,
    });
  } catch (error) {
    next(error);
  }
};
