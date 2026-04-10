import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import ApiError from "../utils/apiError.js";

// Helper for checkAndAutoUnblock logic mentioned in spec
const checkAndAutoUnblock = async (user) => {
  if (!user.isBlocked) return false;
  
  if (user.blockedReason === "manualblock") {
    return false;  // Manual blocks never auto-expire
  }
  
  if (user.blockedUntil && user.blockedUntil <= new Date()) {
    user.isBlocked = false;
    user.loginAttempts = 0;
    user.officerIdAttempts = 0;
    user.unblockedAt = new Date();
    user.unblockedBy = null;  // Auto-unblock
    
    await user.save();
    
    await AuditLog.create({
      action: "accountunblocked",
      targetUser: user._id,
      metadata: { auto: true },
      timestamp: new Date()
    });
    
    return true;  // Was unblocked
  }
  
  return false;  // Still blocked
};

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError("Authentication required.", 401);
    }
    
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      throw new ApiError("Authentication required.", 401);
    }
    
    // Check and auto-unblock if applicable
    await checkAndAutoUnblock(user);
    
    // Recheck block status after potential auto-unblock
    if (user.isBlocked) {
      if (user.blockedReason === "manualblock") {
        throw new ApiError("Account access restricted.", 403);
      } else {
        throw new ApiError("Account temporarily locked.", 403);
      }
    }
    
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      next(new ApiError("Session expired. Please log in again.", 401));
    } else {
      next(error);
    }
  }
};

export const requireOfficer = [
  protect,
  (req, res, next) => {
    if (!["officer", "superadmin"].includes(req.user.role)) {
      return next(new ApiError("Insufficient permissions.", 403));
    }
    next();
  }
];

export const requireSuperAdmin = [
  protect,
  (req, res, next) => {
    if (req.user.role !== "superadmin") {
      return next(new ApiError("Insufficient permissions.", 403));
    }
    next();
  }
];

export { checkAndAutoUnblock };
