import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const UserSchema = new mongoose.Schema({
  // Basic Info
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true, 
    trim: true,
    index: true
  },
  phone: { type: String, required: false }, // Made optional if it was missing in registration forms earlier, but spec says required. Let's keep required if we update frontend. We will.
  password: { type: String, required: true, select: false },
  
  // Role
  role: {
    type: String,
    enum: ["user", "officer", "superadmin"],
    default: "user",
    index: true
  },
  
  // User-specific
  dateOfBirth: Date,
  city: String,
  
  // Officer-specific
  officerTokenUsed: { type: mongoose.Schema.Types.ObjectId, ref: "OfficerToken" },
  
  // Status
  isActive: { type: Boolean, default: true },
  isEmailVerified: { type: Boolean, default: false },
  
  // Blocking
  isBlocked: { type: Boolean, default: false, index: true },
  blockedAt: Date,
  blockedUntil: Date,
  blockedReason: {
    type: String,
    enum: [
      "toomanyloginattempts",
      "toomanyofficeridattempts",
      "toomanyregofficeridattempts",
      "manualblock"
    ]
  },
  blockedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  unblockedAt: Date,
  unblockedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  
  // Attempt Tracking
  loginAttempts: { type: Number, default: 0 },
  officerIdAttempts: { type: Number, default: 0 },
  lastLoginAttemptAt: Date,
  
  // Promotion
  promotedAt: Date,
  promotedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  demotedAt: Date,
  demotedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  
  // Sessions
  activeSessions: [{
    sessionId: String,
    deviceInfo: String,
    ipAddress: String,
    createdAt: Date,
    lastActiveAt: Date
  }],
  
  // Metadata
  lastLoginAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: Date
}, {
  timestamps: true, versionKey: false
});

// Hashes password before saving
UserSchema.pre("save", async function(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Remove sensitive fields
UserSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.password;
  delete user.loginAttempts;
  delete user.officerIdAttempts;
  delete user.activeSessions;
  return user;
};

const User = mongoose.model("User", UserSchema);
export default User;
