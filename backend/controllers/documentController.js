import Document from "../models/Document.js";
import Application from "../models/Application.js";
import ApiError from "../utils/apiError.js";

export const uploadDocument = async (req, res, next) => {
  try {
    const { applicationId, type } = req.body;

    if (!req.file) {
      throw new ApiError("No file uploaded. Please choose a valid document.", 400);
    }

    const application = await Application.findOne({ _id: applicationId, userId: req.user._id });
    if (!application) {
      throw new ApiError("Application not found.", 404);
    }

    const existingDoc = await Document.findOne({ applicationId, type });
    if (existingDoc) {
      throw new ApiError("A document of this type has already been uploaded for this application and cannot be replaced.", 403);
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    
    // Immutable creation
    const doc = await Document.create({
      applicationId,
      type,
      fileUrl,
      uploadedAt: new Date(),
    });

    res.status(201).json({
      success: true,
      message: "Document uploaded successfully.",
      data: doc,
    });
  } catch (error) {
    next(error);
  }
};

export const getDocuments = async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    const docs = await Document.find({ applicationId }).sort({ uploadedAt: -1 });

    res.status(200).json({
      success: true,
      data: docs,
    });
  } catch (error) {
    next(error);
  }
};
