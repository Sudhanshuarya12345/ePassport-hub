import User from "../models/User.js";
import Application from "../models/Application.js";
import OfficerToken from "../models/OfficerToken.js";
import AuditLog from "../models/AuditLog.js";
import ApiError from "../utils/apiError.js";

// Block User
export const blockUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = "Manual block by Super Admin" } = req.body;

    const user = await User.findById(id);
    if (!user) throw new ApiError("User not found.", 404);

    if (user.role === "superadmin") {
       throw new ApiError("Cannot block another Super Admin.", 403);
    }

    user.isBlocked = true;
    user.blockedAt = new Date();
    user.blockedUntil = undefined;
    user.blockedReason = "manualblock";
    user.blockedBy = req.user._id;
    user.loginAttempts = 0;
    user.officerIdAttempts = 0;

    await user.save();

    await AuditLog.create({
      action: "accountblocked",
      targetUser: user._id,
      performedBy: req.user._id,
      metadata: { reason, manual: true },
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, message: "User has been blocked." });
  } catch (error) {
    next(error);
  }
};

// Unblock User
export const unblockUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) throw new ApiError("User not found.", 404);

    user.isBlocked = false;
    user.unblockedAt = new Date();
    user.unblockedBy = req.user._id;
    user.loginAttempts = 0;
    user.officerIdAttempts = 0;

    await user.save();

    await AuditLog.create({
      action: "accountunblocked",
      targetUser: user._id,
      performedBy: req.user._id,
      metadata: { manual: true },
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, message: "User has been unblocked." });
  } catch (error) {
    next(error);
  }
};

// Change Role
export const changeRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newRole } = req.body;
    const normalizedRole = String(newRole || "").toLowerCase();

    const user = await User.findById(id);
    if (!user) throw new ApiError("User not found.", 404);

    if (!["user", "officer", "superadmin"].includes(normalizedRole)) {
      throw new ApiError("Invalid role selected.", 400);
    }

    if (user.role === normalizedRole) {
      return res.status(200).json({ success: true, previousRole: user.role, newRole: user.role, message: "Role is unchanged." });
    }

    // Business rule: users cannot be promoted and role cannot be changed to normal user.
    if (user.role === "user") {
      throw new ApiError("A normal User cannot be promoted. Only an Officer can be promoted to Super Admin.", 400);
    }

    if (normalizedRole === "user") {
      throw new ApiError("Cannot change role to normal User. Remove from company instead.", 400);
    }

    // Only Officer -> Super Admin and Super Admin -> Officer are valid transitions.
    if (user.role === "officer" && normalizedRole !== "superadmin") {
      throw new ApiError("Officer can only be promoted to Super Admin.", 400);
    }

    if (user.role === "superadmin" && normalizedRole !== "officer") {
      throw new ApiError("Super Admin can only be changed to Officer.", 400);
    }


    if (normalizedRole === "superadmin" && user.role !== "superadmin") {
      if (user.role !== "officer") {
         throw new ApiError("Can only promote an Officer to Super Admin.", 400);
      }
      const superAdminCount = await User.countDocuments({ role: "superadmin" });
      if (superAdminCount >= 100) {
         throw new ApiError("System capacity for Super Admins (100) has been reached.", 403);
      }
    }
    
    if (normalizedRole === "officer" && user.role === "superadmin") {
      if (user._id.toString() === req.user._id.toString()) {
         throw new ApiError("Cannot demote self.", 400);
      }
    }
    
    if (normalizedRole === "officer" && user.role !== "officer") {
      const officerCount = await User.countDocuments({ role: "officer" });
      if (officerCount >= 10000) {
        throw new ApiError("System capacity for Officers (10000) has been reached.", 403);
      }
    }

    const previousRole = user.role;
    user.role = normalizedRole;
    
    if (normalizedRole === "superadmin") {
      user.promotedAt = new Date();
      user.promotedBy = req.user._id;
    } else if (normalizedRole === "officer" && previousRole === "superadmin") {
      user.demotedAt = new Date();
      user.demotedBy = req.user._id;
    }

    await user.save();

    await AuditLog.create({
      action: normalizedRole === "superadmin" ? "rolepromoted" : "roledemoted",
      targetUser: user._id,
      performedBy: req.user._id,
      metadata: { previousRole, newRole: normalizedRole },
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, previousRole, newRole: normalizedRole });
  } catch (error) {
    next(error);
  }
};

// List Users
export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password");
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

// Get User Detail
export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("-password -activeSessions -loginAttempts");
    if (!user) throw new ApiError("User not found", 404);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// View Audit Logs
export const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(100).populate("performedBy targetUser", "name email");
    res.status(200).json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
};

// Delete User
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    if (id === req.user._id.toString()) {
       throw new ApiError("Cannot delete yourself.", 400);
    }
    
    const user = await User.findById(id);
    if (!user) throw new ApiError("User not found.", 404);
    
    if (user.role === "superadmin") {
       throw new ApiError("Cannot delete a Super Admin. Demote them first.", 403);
    }

    await User.findByIdAndDelete(id);
    
    await AuditLog.create({
      action: "userdeleted",
      performedBy: req.user._id,
      metadata: { deletedUserId: id, deletedUserEmail: user.email, previousRole: user.role },
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, message: "User permanently deleted." });
  } catch (error) {
    next(error);
  }
};
