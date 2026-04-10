import crypto from "crypto";
import bcrypt from "bcryptjs";
import Application from "../models/Application.js";
import OfficerToken from "../models/OfficerToken.js";
import Notification from "../models/Notification.js";
import AuditLog from "../models/AuditLog.js";
import ApiError from "../utils/apiError.js";

// List all applications (for officer/admin view)
export const getAllApplications = async (req, res, next) => {
  try {
    // Only return applications that are not in 'Pending' (Draft) state
    const apps = await Application.find({ status: { $ne: 'Pending' } }).sort({ submittedAt: -1 }).populate('userId', 'name email');
    res.status(200).json({ success: true, data: apps });
  } catch (error) {
    next(error);
  }
};

export const getApplication = async (req, res, next) => {
  try {
    const app = await Application.findById(req.params.id).populate('userId', 'name email');
    if (!app) throw new ApiError("Application not found", 404);
    res.status(200).json({ success: true, data: app });
  } catch (error) {
    next(error);
  }
};

// Change Status
export const changeStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason, note } = req.body;

    const validStatuses = ["Under Review", "documentissue", "Approved", "Rejected", "dispatched"];
    if (!validStatuses.includes(status)) {
       throw new ApiError("Invalid status.", 400);
    }

    const app = await Application.findById(id).populate('userId', 'name email');
    if (!app) throw new ApiError("Application not found.", 404);

    const oldStatus = app.status;
    app.status = status;

    if (status === "Under Review" && oldStatus !== "Under Review") {
      app.reviewedBy = req.user._id;
      app.reviewStartedAt = new Date();
    }
    
    if (['Approved', 'Rejected'].includes(status)) {
       app.reviewCompletedAt = new Date();
    }

    if (status === "Rejected" && reason) {
       app.rejectionReason = reason;
    }

    app.statusHistory.push({
      status,
      changedBy: req.user._id,
      changedAt: new Date(),
      reason,
      note
    });

    await app.save();

    // Map status to notification type
    const notifTypeMap = {
      "Under Review": "applicationunderreview",
      "documentissue": "documentissue",
      "Approved": "applicationapproved",
      "Rejected": "applicationrejected",
      "dispatched": "applicationdispatched"
    };

    if (notifTypeMap[status]) {
      await Notification.create({
        userId: app.userId._id,
        type: notifTypeMap[status],
        title: `Application ${status}`,
        message: `Your application ${app.applicationNumber} status changed to ${status}. ${reason ? 'Reason: ' + reason : ''}`,
        applicationId: app._id
      });
    }

    await AuditLog.create({
      action: "applicationstatuschanged",
      performedBy: req.user._id,
      targetApplication: app._id,
      metadata: { oldStatus, newStatus: status, reason },
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, data: app });
  } catch (error) {
    next(error);
  }
};

// Generate Officer ID
export const generateToken = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const generatedCount = await OfficerToken.countDocuments({
       createdBy: req.user._id,
       createdAt: { $gte: today }
    });
    
    const limit = req.user.role === "superadmin" ? 1000 : 5;
    
    if (generatedCount >= limit) {
       throw new ApiError(`Daily limit reached. You can generate a maximum of ${limit} tokens per day.`, 429);
    }

    // Generate specific format OFC-[4 alphanumeric]-[YYYY]-[3 alphanumeric]
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const rand = (len) => Array.from(crypto.randomFillSync(new Uint8Array(len))).map((x) => chars[x % chars.length]).join('');
    
    const year = new Date().getFullYear();
    const tokenStr = `OFC-${rand(6)}-${year}-${rand(6)}`;
    
    const tokenHash = await bcrypt.hash(tokenStr, 12);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const ot = await OfficerToken.create({
      token: tokenStr,
      tokenHash,
      createdBy: req.user._id,
      createdByRole: req.user.role,
      expiresAt
    });
    
    await AuditLog.create({
      action: "officertokengenerated",
      performedBy: req.user._id,
      metadata: { tokenId: ot._id },
      ipAddress: req.ip
    });

    const remainingToday = limit - (await OfficerToken.countDocuments({
      createdBy: req.user._id,
      createdAt: { $gte: today }
    }));

    res.status(200).json({ success: true, token: tokenStr, expiresAt, remainingToday });
  } catch (error) {
    next(error);
  }
};
