/**
 * LoginPage – Refactored split-panel auth layout with branding on left, dynamic auth forms on right.
 * Supports OTP Flow, Pass requirements, and Role toggles.
 */
import { useState, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import Button from "../components/ui/Button";
import { Lock, Mail, User, ArrowLeft, Shield, Zap, FileCheck, Eye, EyeOff, Sparkles, X, MapPin, Calendar, BadgeCheck } from "lucide-react";
import { COUNTRY_CODE_OPTIONS, formatInternationalPhone, isValidInternationalPhone } from "../utils/phone";

const getPasswordStrength = (pw) => {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-red-500" };
  if (score <= 2) return { score: 2, label: "Fair", color: "bg-orange-500" };
  if (score <= 3) return { score: 3, label: "Good", color: "bg-amber-500" };
  if (score <= 4) return { score: 4, label: "Strong", color: "bg-emerald-500" };
  return { score: 5, label: "Very Strong", color: "bg-emerald-600" };
};

const isPasswordPolicyValid = (pw) => {
  const value = String(pw || "");
  return (
    value.length >= 12 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /[0-9]/.test(value) &&
    /[^A-Za-z0-9]/.test(value)
  );
};

const isAtLeastAge = (dobValue, minimumAge) => {
  const value = String(dobValue || "").trim();
  if (!value) return false;

  const dob = new Date(value);
  if (Number.isNaN(dob.getTime())) return false;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }

  return age >= minimumAge;
};

function LoginPage() {
  const { login, register, sendOtp, loading } = useAuth();
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [role, setRole] = useState("user"); // "user" | "officer"
  const [regStep, setRegStep] = useState(1); // 1 = Details, 2 = OTP
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register: formRegister,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm({
    shouldUnregister: false,
    defaultValues: {
      name: "",
      email: "",
      phoneCountryCode: "+91",
      phoneLocalNumber: "",
      city: "",
      dateOfBirth: "",
      password: "",
      confirmPassword: "",
      officerId: "",
      otp: "",
    },
  });

  const passwordValue = watch("password");
  const confirmPasswordValue = watch("confirmPassword");
  const officerIdValue = watch("officerId");
  const nameValue = watch("name");
  const emailValue = watch("email");
  const phoneCountryCodeValue = watch("phoneCountryCode");
  const phoneLocalNumberValue = watch("phoneLocalNumber");
  const cityValue = watch("city");
  const dateOfBirthValue = watch("dateOfBirth");
  const minimumAge = role === "user" ? 15 : 18;
  const strength = useMemo(() => getPasswordStrength(passwordValue), [passwordValue]);
  const isPasswordValid = useMemo(() => isPasswordPolicyValid(passwordValue), [passwordValue]);
  const isPhoneValid = useMemo(
    () => isValidInternationalPhone(formatInternationalPhone(phoneCountryCodeValue, phoneLocalNumberValue)),
    [phoneCountryCodeValue, phoneLocalNumberValue]
  );
  const isDobAgeValid = useMemo(
    () => isAtLeastAge(dateOfBirthValue, minimumAge),
    [dateOfBirthValue, minimumAge]
  );
  const isPasswordMismatch =
    mode === "register" &&
    regStep === 1 &&
    Boolean(confirmPasswordValue) &&
    passwordValue !== confirmPasswordValue;

  const isStepOneReadyForOtp = useMemo(() => {
    if (mode !== "register" || regStep !== 1) return true;

    const sharedFieldsValid = [
      nameValue,
      emailValue,
      phoneCountryCodeValue,
      phoneLocalNumberValue,
      cityValue,
      dateOfBirthValue,
      passwordValue,
      confirmPasswordValue,
    ].every((field) => String(field || "").trim() !== "");

    const officerFieldValid = role === "officer" ? String(officerIdValue || "").trim() !== "" : true;

    return sharedFieldsValid && officerFieldValid && isPasswordValid && isPhoneValid && !isPasswordMismatch && isDobAgeValid;
  }, [
    mode,
    regStep,
    nameValue,
    emailValue,
    phoneCountryCodeValue,
    phoneLocalNumberValue,
    cityValue,
    dateOfBirthValue,
    passwordValue,
    confirmPasswordValue,
    role,
    officerIdValue,
    isPasswordValid,
    isPhoneValid,
    isPasswordMismatch,
    isDobAgeValid,
  ]);

  const handleSendOtp = async () => {
    try {
       setError("");
       const values = getValues();
       
       if (values.password !== values.confirmPassword) {
          setError("Passwords do not match.");
          return;
       }
       if (!isPasswordValid) {
          setError("Password does not meet the minimum requirements.");
          return;
       }
       if (!isAtLeastAge(values.dateOfBirth, minimumAge)) {
         setError(`Must be ${minimumAge} or older.`);
         return;
       }

       const formattedPhone = formatInternationalPhone(values.phoneCountryCode, values.phoneLocalNumber);
       if (!isValidInternationalPhone(formattedPhone)) {
         setError("Enter a valid mobile number with country code.");
         return;
       }

       await sendOtp({
         email: values.email,
         role,
         ...(role === "officer" ? { officerId: values.officerId } : {}),
       });
       setRegStep(2);
    } catch (e) {
       setError(e?.response?.data?.message || "Failed to send OTP.");
    }
  };

  const onSubmit = async (values) => {
    try {
      setError("");
      
      // Handle Login
      if (mode === "login") {
        const payload = { email: values.email, password: values.password, asRole: role };
        if (role === "officer") payload.officerId = values.officerId;
        
        await login(`/auth/login/${role}`, payload);
        const next = location.state?.from || "/dashboard";
        navigate(next, { replace: true });
        return;
      }
      
      // Handle Registration
      if (mode === "register") {
         if (regStep === 1) {
            await handleSendOtp();
         } else if (regStep === 2) {
            const endpoint = `/auth/register/${role}`;
            const payload = {
            name: values.name,
            email: values.email,
            phone: formatInternationalPhone(values.phoneCountryCode, values.phoneLocalNumber),
            city: values.city,
            dateOfBirth: values.dateOfBirth,
            password: values.password,
            confirmPassword: values.confirmPassword,
            otp: values.otp,
               role,
            ...(role === "officer" ? { officerId: values.officerId } : {}),
            };
            await register(endpoint, payload);
            const next = location.state?.from || "/onboarding";
            navigate(next, { replace: true });
         }
      }
    } catch (e) {
      setError(e?.response?.data?.message || e.message || "Authentication failed. Please try again.");
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-surface-muted">
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl items-center px-4 py-8">
        <div className="grid w-full overflow-hidden rounded-3xl border border-border bg-surface shadow-elevated lg:grid-cols-5 transition-all">
          
          {/* ── Left: Branding Panel ────────────────────────────────────── */}
          <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-accent-600 p-10 lg:col-span-2 lg:flex">
             <div className="relative z-10">
              <Link to="/" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-white">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-sm font-black backdrop-blur-sm">P</span>
                PassFlow
              </Link>
              <h2 className="mt-10 text-2xl font-extrabold leading-tight text-white">
                {role === "officer" ? "Officer Portal" : "Your passport journey starts here."}
              </h2>
            </div>
          </div>

          {/* ── Right: Form Panel ──────────────────────────────────────── */}
          <div className="p-8 sm:p-10 lg:col-span-3">
             <div className="mb-6 flex gap-1 rounded-xl bg-surface-subtle p-1">
              {["user", "officer"].map((r) => (
                <button
                  key={r} type="button" onClick={() => { setRole(r); setRegStep(1); setError(""); if (r === "user") setValue("officerId", ""); }}
                  className={`relative flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-all ${
                    role === r ? "text-primary-700" : "text-text-secondary"
                  }`}
                >
                  {role === r && (
                    <motion.span layoutId="roleTab" className="absolute inset-0 rounded-lg bg-surface shadow-sm border border-border" />
                  )}
                  <span className="relative z-10 uppercase tracking-wider">{r} Portal</span>
                </button>
              ))}
            </div>
            {role === "user" && (
              <p className="mb-4 text-xs text-text-muted">
                Super Admin accounts also sign in through User Portal.
              </p>
            )}

            <div className="mb-6 flex gap-3 border-b border-border pb-4">
               <button type="button" onClick={() => { setMode("login"); setRegStep(1); setError(""); }} className={`text-sm font-bold ${mode === "login" ? "text-text-primary" : "text-text-muted"}`}>Log in</button>
               <button type="button" onClick={() => { setMode("register"); setRegStep(1); setError(""); }} className={`text-sm font-bold ${mode === "register" ? "text-text-primary" : "text-text-muted"}`}>Register</button>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              {regStep === 1 ? (
                 <>
                   {mode === "register" && (
                     <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label className="label">Full Name <span className="text-red-400">*</span></label>
                          <div className="relative">
                            <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                            <input className="input pl-10" placeholder="John Doe" {...formRegister("name", { required: "Required" })} />
                          </div>
                        </div>
                        
                        <div className="col-span-2">
                           <label className="label">Phone Number <span className="text-red-400">*</span></label>
                           <div className="grid grid-cols-[148px_1fr] gap-2">
                             <select
                               className="input px-3"
                               {...formRegister("phoneCountryCode", { required: "Required" })}
                             >
                               {COUNTRY_CODE_OPTIONS.map((option) => (
                                 <option key={option.value} value={option.value}>
                                   {option.label}
                                 </option>
                               ))}
                             </select>
                             <input
                               className="input"
                               placeholder="9876543210"
                               inputMode="tel"
                               {...formRegister("phoneLocalNumber", {
                                 required: "Required",
                                 pattern: { value: /^\d{6,14}$/, message: "Enter valid mobile number" },
                               })}
                             />
                           </div>
                           {errors.phoneLocalNumber?.message && (
                             <p className="mt-1 text-xs text-red-500">{errors.phoneLocalNumber.message}</p>
                           )}
                        </div>

                        <div>
                           <label className="label">Date of Birth <span className="text-red-400">*</span></label>
                           <div className="relative">
                             <Calendar size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                             <input type="date" className="input pl-10 px-2" {...formRegister("dateOfBirth", { required: "Required" })} />
                           </div>
                        </div>

                        <div>
                           <label className="label">City <span className="text-red-400">*</span></label>
                           <div className="relative">
                             <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                             <input className="input pl-10" placeholder="Mumbai" {...formRegister("city", { required: "Required" })} />
                           </div>
                        </div>
                     </div>
                   )}

                   <div>
                     <label className="label">Email <span className="text-red-400">*</span></label>
                     <div className="relative">
                       <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                       <input type="email" className="input pl-10" placeholder="you@example.com" {...formRegister("email", { required: "Required" })} />
                     </div>
                   </div>

                   {role === "officer" && (
                    <div>
                      <label className="label">Officer ID <span className="text-red-400">*</span></label>
                      <div className="relative">
                        <BadgeCheck size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                        <input className="input pl-10" placeholder="OFC-B42A-2025-X2Z" {...formRegister("officerId", { required: "Officer ID required" })} />
                      </div>
                    </div>
                   )}

                   <div>
                     <label className="label">Password <span className="text-red-400">*</span></label>
                     <div className="relative">
                       <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                       <input type={showPassword ? "text" : "password"} className="input pl-10" placeholder="••••••••" {...formRegister("password", { required: "Required" })} />
                     </div>

                     {mode === "register" && passwordValue && (
                       <div className="mt-2.5">
                         <div className="flex gap-1">
                           {[1, 2, 3, 4, 5].map((i) => (
                             <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength.score ? strength.color : "bg-border"}`} />
                           ))}
                         </div>
                         <p className="mt-1 text-[10px] text-text-muted">Requires 12+ chars, uppercase, lowercase, numbers, symbols</p>
                       </div>
                     )}
                   </div>

                   {mode === "register" && (
                     <div>
                       <label className="label">Confirm Password <span className="text-red-400">*</span></label>
                       <div className="relative">
                         <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                         <input type={showPassword ? "text" : "password"} className="input pl-10" placeholder="••••••••" {...formRegister("confirmPassword", { required: "Required" })} />
                       </div>
                    </div>
                   )}
                 </>
              ) : (
                 <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                    <div className="rounded-xl bg-primary-50 p-4 border border-primary-100 mb-4 text-sm text-primary-800">
                       We've sent a 6-digit OTP to <strong>{watch("email")}</strong>. Please enter it below to verify your email.
                    </div>
                    <div>
                       <label className="label text-center">Enter OTP <span className="text-red-400">*</span></label>
                       <input className="input text-center text-xl tracking-widest font-bold h-14" maxLength="6" placeholder="------" {...formRegister("otp", { required: "OTP is required" })} />
                    </div>
                    <button type="button" onClick={() => setRegStep(1)} className="mt-4 text-xs font-semibold text-primary-600 block text-center w-full">Back to Details</button>
                 </motion.div>
              )}

                {mode === "register" && regStep === 1 && passwordValue && !isPasswordValid && (
                  <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-700">
                    Password must be at least 12 characters and include uppercase, lowercase, number, and special character.
                  </p>
                )}

                {mode === "register" && regStep === 1 && isPasswordMismatch && (
                  <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-700">
                    Password and confirm password must match.
                  </p>
                )}

                {mode === "register" && regStep === 1 && phoneLocalNumberValue && !isPhoneValid && (
                  <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-700">
                    Enter a valid mobile number with country code.
                  </p>
                )}

                {mode === "register" && regStep === 1 && dateOfBirthValue && !isDobAgeValid && (
                  <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-700">
                    {`Must be ${minimumAge} or older.`}
                  </p>
                )}

              {error && <p className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-600">{error}</p>}

                <Button type="submit" disabled={loading || !isStepOneReadyForOtp} className="w-full py-3">
                {loading ? "Processing..." : (mode === "login" ? "Login" : (regStep === 1 ? "Continue" : "Complete Registration"))}
              </Button>
            </form>
          </div>
        </div>
      </div>


    </div>
  );
}

export default LoginPage;
