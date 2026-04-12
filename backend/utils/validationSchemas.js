import Joi from "joi";

const registerBaseSchema = {
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().regex(/^\+?[1-9]\d{9,14}$/).required(),
  city: Joi.string().min(2).max(50).required(),
  dateOfBirth: Joi.date().iso().max(new Date(Date.now() - 18 * 365.25 * 24 * 60 * 60 * 1000)).required()
    .messages({ "date.max": "Must be 18 or older" }),
  password: Joi.string()
    .min(12)
    .regex(/[A-Z]/, "uppercase")
    .regex(/[a-z]/, "lowercase")
    .regex(/[0-9]/, "number")
    .regex(/[^A-Za-z0-9]/, "special character")
    .required()
    .messages({
      "string.pattern.name": "Password must contain at least one {#name}",
      "string.min": "Password must be at least 12 characters long"
    }),
  confirmPassword: Joi.any().valid(Joi.ref('password')).required().messages({"any.only": "Passwords do not match"}),
  otp: Joi.string().length(6).required(),
};

export const registerUserSchema = Joi.object({
  ...registerBaseSchema,
  role: Joi.string().valid('user').default('user'),
  officerId: Joi.forbidden(),
});

export const registerOfficerSchema = Joi.object({
  ...registerBaseSchema,
  role: Joi.string().valid('officer').default('officer'),
  officerId: Joi.string().required(),
});

// Backward-compatible alias for older imports.
export const registerSchema = registerUserSchema;

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  asRole: Joi.string().valid('user', 'officer').default('user'),
  officerId: Joi.string().when('asRole', { is: 'officer', then: Joi.required(), otherwise: Joi.optional() }),
});

export const loginUserSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  asRole: Joi.string().valid('user').default('user'),
  officerId: Joi.forbidden(),
});

export const loginOfficerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  asRole: Joi.string().valid('officer').default('officer'),
  officerId: Joi.string().required(),
});

export const sendOtpSchema = Joi.object({
  email: Joi.string().email().required(),
  role: Joi.string().valid('user', 'officer').default('user'),
  officerId: Joi.string().when('role', { is: 'officer', then: Joi.required(), otherwise: Joi.forbidden() }),
});

export const saveStepSchema = Joi.object({
  applicationId: Joi.string().required(),
  step: Joi.number().integer().min(1).max(5).required(),
  payload: Joi.object().required(),
});

export const submitSchema = Joi.object({
  applicationId: Joi.string().required(),
});

export const bookAppointmentSchema = Joi.object({
  applicationId: Joi.string().required(),
  date: Joi.string().required(),
  timeSlot: Joi.string().required(),
  center: Joi.string().required(),
});
