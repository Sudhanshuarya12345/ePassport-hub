import Joi from "joi";

const MINIMUM_USER_AGE = 15;
const MINIMUM_OFFICER_AGE = 18;
const APPOINTMENT_LEAD_DAYS = 7;

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getMinimumAppointmentDate = () => {
  const now = new Date();
  const minDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + APPOINTMENT_LEAD_DAYS);
  return formatDateInput(minDate);
};

const userDateOfBirthSchema = Joi.date()
  .iso()
  .max(new Date(Date.now() - MINIMUM_USER_AGE * 365.25 * 24 * 60 * 60 * 1000))
  .required()
  .messages({ "date.max": `Must be ${MINIMUM_USER_AGE} or older` });

const officerDateOfBirthSchema = Joi.date()
  .iso()
  .max(new Date(Date.now() - MINIMUM_OFFICER_AGE * 365.25 * 24 * 60 * 60 * 1000))
  .required()
  .messages({ "date.max": `Must be ${MINIMUM_OFFICER_AGE} or older` });

const registerBaseSchema = {
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().regex(/^\+?[1-9]\d{9,14}$/).required(),
  city: Joi.string().min(2).max(50).required(),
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
  dateOfBirth: userDateOfBirthSchema,
  role: Joi.string().valid('user').default('user'),
  officerId: Joi.forbidden(),
});

export const registerOfficerSchema = Joi.object({
  ...registerBaseSchema,
  dateOfBirth: officerDateOfBirthSchema,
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
  date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .required()
    .custom((value, helpers) => {
      if (value < getMinimumAppointmentDate()) {
        return helpers.error("date.minLead");
      }
      return value;
    }, "minimum appointment lead date validation")
    .messages({
      "string.pattern.base": "Date must be in YYYY-MM-DD format.",
      "date.minLead": `Preferred date must be at least ${APPOINTMENT_LEAD_DAYS} days from today.`,
    }),
  timeSlot: Joi.string().required(),
  center: Joi.string().required(),
});
