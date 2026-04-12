import bcrypt from "bcryptjs";
import crypto from "crypto";
import User from "../models/User.js";
import OtpRecord from "../models/OtpRecord.js";
import RegistrationBlock from "../models/RegistrationBlock.js";
import OfficerToken from "../models/OfficerToken.js";
import AuditLog from "../models/AuditLog.js";
import generateToken from "../utils/generateToken.js";
import ApiError from "../utils/apiError.js";
import { queueEmail } from "../utils/emailQueue.js";

// Utility for progressive delay mapping
const getDelayForAttempt = (attemptNumber) => {
  const delays = {
    1: 0, 2: 0, 3: 1000, 4: 2000, 5: 5000,
    6: 10000, 7: 30000, 8: 60000, 9: 120000,
    10: "block"
  };
  return delays[attemptNumber] || "block";
};

// Utility to block account
const blockAccount = async (user, reason, durationMs) => {
  user.isBlocked = true;
  user.blockedAt = new Date();
  
  if (durationMs) {
    user.blockedUntil = new Date(Date.now() + durationMs);
  } else {
    user.blockedUntil = undefined;
  }
  
  user.blockedReason = reason;
  user.blockedBy = null; // Auto-block usually, pass to params if manual
  user.loginAttempts = 0;
  user.officerIdAttempts = 0;
  
  await user.save();
  
  // Create audit log
  await AuditLog.create({
    action: "accountblocked",
    targetUser: user._id,
    metadata: { reason, auto: !!durationMs, expiresAt: user.blockedUntil },
    timestamp: new Date()
  });

  // Mock email function: console.log(`Blocked ${user.email}`);
};


// 1. Send OTP 
export const sendOtp = async (req, res, next) => {
  try {
    const { email, role = "user", officerId } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    const requestedRole = role === "officer" ? "officer" : "user";

    // In a real app we check RegistrationBlock collection first
    const isBlocked = await RegistrationBlock.findOne({ identifier: normalizedEmail, identifierType: "email" });
    if (isBlocked && isBlocked.blockedUntil > new Date()) {
      throw new ApiError("Registration temporarily unavailable. Try again later.", 403);
    }

    // Officer registration requires a valid Officer ID before OTP can be sent.
    if (requestedRole === "officer") {
      if (!officerId) {
        throw new ApiError("Officer ID is required.", 400);
      }

      const tokenObj = await OfficerToken.findOne({ token: officerId });
      if (!tokenObj || tokenObj.isUsed || tokenObj.expiresAt < new Date() || tokenObj.revokedAt) {
        throw new ApiError("The provided Officer ID is invalid or has expired.", 400);
      }
    }

    // Verify User Uniqueness BEFORE sending OTP
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
       throw new ApiError("An account with this email already exists.", 409);
    }

    // Generate 6-digit OTP using crypto.randomInt (not Math.random)
    const otp = crypto.randomInt(100000, 999999).toString();
    
    // Attempt to deliver the OTP email
    try {
      await queueEmail(normalizedEmail, "PassFlow Registration OTP", `Your PassFlow OTP is: ${otp}. This code expires in 10 minutes.`);
    } catch (emailError) {
      console.error("OTP email delivery failed:", emailError.message);
      throw new ApiError(
        "Unable to send OTP email. Please try again in a moment.",
        502
      );
    }

    if (process.env.NODE_ENV !== "production") {
      console.log(`[DEV ONLY] OTP for ${normalizedEmail}: ${otp}`);
    }

    const otpHash = await bcrypt.hash(otp, 12);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

    await OtpRecord.create({
      email: normalizedEmail,
      otpHash,
      purpose: "registration",
      expiresAt,
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, message: "OTP sent successfully." });
  } catch (error) {
    next(error);
  }
};

// 2. Register (OTP Verification integrated)
export const register = async (req, res, next) => {
  try {
    const { name, email, phone, city, dateOfBirth, password, confirmPassword, otp, role, officerId } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    // Passwords mismatch
    if (password !== confirmPassword) {
      throw new ApiError("Passwords do not match.", 400);
    }

    // Verify OTP first
    const otpRecord = await OtpRecord.findOne({ email: normalizedEmail, isUsed: false, purpose: 'registration' }).sort({ createdAt: -1 });
    if (!otpRecord) throw new ApiError("Invalid or expired OTP.", 400);
    
    // Check if TTL has naturally expired but object remains via query
    if (otpRecord.expiresAt < new Date()) {
       throw new ApiError("OTP has expired.", 400);
    }

    const isOtpValid = await bcrypt.compare(otp, otpRecord.otpHash);
    if (!isOtpValid) throw new ApiError("Invalid OTP.", 400);

    // Verify User uniqueness before consuming OTP.
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new ApiError("An account with this email already exists.", 409);
    }

    // Officer ID mapping
    let matchedOfficerToken = null;
    if (role === "officer") {
      if (!officerId) throw new ApiError("Officer ID is required.", 400);
      
      const tokenObj = await OfficerToken.findOne({ token: officerId });
      if (!tokenObj || tokenObj.isUsed || tokenObj.expiresAt < new Date() || tokenObj.revokedAt) {
         throw new ApiError("The provided Officer ID is invalid or has expired.", 400);
      }

      const totalOfficers = await User.countDocuments({ role: "officer" });
      if (totalOfficers >= 1000) {
        throw new ApiError("System capacity for Officers (1000) has been reached. Contact administration.", 403);
      }

      matchedOfficerToken = tokenObj;
    }

    // Assign Role safely
    const finalRole = role === "officer" ? "officer" : "user";

    const user = await User.create({
      name,
      email: normalizedEmail,
      phone,
      city,
      dateOfBirth,
      password,
      role: finalRole,
      isEmailVerified: true,
      officerTokenUsed: matchedOfficerToken ? matchedOfficerToken._id : null,
      lastLoginAt: new Date(),
    });

    try {
      otpRecord.isUsed = true;
      const finalizeWrites = [otpRecord.save()];

      if (matchedOfficerToken) {
        matchedOfficerToken.isUsed = true;
        matchedOfficerToken.usedAt = new Date();
        matchedOfficerToken.usedBy = user._id;
        finalizeWrites.push(matchedOfficerToken.save());
      }

      await Promise.all(finalizeWrites);
    } catch (finalizeError) {
      await User.findByIdAndDelete(user._id).catch(() => {});
      throw new ApiError("Registration could not be completed. Please try again.", 500);
    }

    await AuditLog.create({
      action: finalRole === "officer" ? "registerofficer" : "registeruser",
      targetUser: user._id,
      timestamp: new Date()
    });

    res.status(201).json({
      success: true,
      message: "Registration successful.",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    next(error);
  }
};


// 3. User & Officer Login
export const login = async (req, res, next) => {
  try {
    const { email, password, officerId, asRole = "user" } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const requestedRole = asRole === "officer" ? "officer" : "user";

    // Step 1: Find user (Generic search, we don't reveal existence)
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    // Generic error msg per spec
    const GENERIC_ERROR = requestedRole === "officer"
      ? "Invalid credentials. Please verify all fields." 
      : "Invalid credentials. Please check your email and password.";

    const allowedPortalRoles = requestedRole === "officer"
      ? ["officer"]
      : ["user", "superadmin"];

    // Step 2 & 3: Check block status
    if (user && user.isBlocked) {
      // Auto-unblock check
      if (user.blockedReason !== "manualblock" && user.blockedUntil && user.blockedUntil <= new Date()) {
        user.isBlocked = false;
        user.loginAttempts = 0;
        user.officerIdAttempts = 0;
        user.unblockedAt = new Date();
        await user.save();
      } else {
        if (user.blockedReason === "manualblock") {
          throw new ApiError("Account access restricted. Contact support.", 403);
        } else {
          // Calculate remaining time
          throw new ApiError("Account temporarily locked. Try again later.", 403);
        }
      }
    }
    // Step 3b: Login attempt timeout reset
    // If the last failed attempt was more than 8 hours ago and the account isn't blocked, reset attempts.
    if (user && !user.isBlocked && user.lastLoginAttemptAt) {
      const eightHoursMs = 8 * 60 * 60 * 1000;
      if (new Date() - user.lastLoginAttemptAt > eightHoursMs) {
        user.loginAttempts = 0;
        user.officerIdAttempts = 0;
        await user.save();
      }
    }

    // Step 4: Verify Password 
    const isMatch = user ? await bcrypt.compare(password, user.password) : false;
    const hasPortalAccess = user ? allowedPortalRoles.includes(user.role) : false;

    if (!isMatch || !hasPortalAccess) {
       // Increment attempt counter safely even if user doesn't exist
       if (user) {
         user.loginAttempts = (user.loginAttempts || 0) + 1;
         user.lastLoginAttemptAt = new Date();
         
         if (user.loginAttempts >= 5) {
           const durationMs = user.role === "officer" ? null : 8 * 60 * 60 * 1000;
           await blockAccount(user, "toomanyloginattempts", durationMs);
           
           if (user.role === "officer") {
             throw new ApiError("Account restricted due to too many attempts. Please contact Super Admin to unblock.", 403);
           } else {
             throw new ApiError("Account temporarily locked due to too many attempts. Try again after 8 hours.", 403);
           }
         }
         
         const delay = getDelayForAttempt(user.loginAttempts);
         await user.save();
         
         // Apply progressive delay (simulation of backoff)
         if (typeof delay === 'number' && delay > 0) {
           await new Promise(r => setTimeout(r, delay));
         }
       } else {
          // Random delay to combat timing attacks if user doesn't exist
          await new Promise(r => setTimeout(r, Math.random() * 500));
       }
       throw new ApiError(GENERIC_ERROR, 401);
    }

    if (!user.isEmailVerified) {
      throw new ApiError("Email verification pending. Please complete OTP verification before login.", 403);
    }

    // Step 5: Officer ID verification (if login as officer)
    if (requestedRole === "officer") {
      if (!user.officerTokenUsed) {
         throw new ApiError(GENERIC_ERROR, 401);
      }

      // Fetch token String
      const tokenRec = await OfficerToken.findById(user.officerTokenUsed);
      const isOfficerIdValid = Boolean(
        tokenRec &&
        tokenRec.token === officerId &&
        !tokenRec.revokedAt &&
        tokenRec.expiresAt >= new Date()
      );

      if (!isOfficerIdValid) {
        user.officerIdAttempts += 1;
        if (user.officerIdAttempts >= 5) {
          await blockAccount(user, "toomanyofficeridattempts", null);
          throw new ApiError("Account restricted. Please contact Super Admin to unblock.", 403);
        }
        await user.save();
        throw new ApiError(GENERIC_ERROR, 401);
      }
    }
    
    // Step 6: Successful authentication — reset ALL attempt counters atomically
    user.loginAttempts = 0;
    user.officerIdAttempts = 0;
    user.lastLoginAttemptAt = null;
    user.lastLoginAt = new Date();
    await user.save();

    await AuditLog.create({
      action: "loginsuccess",
      targetUser: user._id,
      performedBy: user._id,
      ipAddress: req.ip || req.headers['x-forwarded-for'] || 'unknown',
      metadata: { role: user.role, asRole: requestedRole },
      timestamp: new Date()
    });

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

// 4. Me endpoint
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) throw new ApiError("User not found", 404);
    
    // Construct Profile Card details
    let position = "Applicant";
    if (user.role === "officer") position = "Verification Officer";
    if (user.role === "superadmin") position = "Super Administrator";
    
    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        position,
        lastLoginAt: user.lastLoginAt,
        memberSince: user.createdAt,
      }
    });
  } catch (error) {
    next(error);
  }
};