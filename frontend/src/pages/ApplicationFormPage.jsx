import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import { StaggerContainer, FadeIn } from "../components/ui/Motion";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import FloatingInput from "../components/ui/FloatingInput";
import ProgressBar from "../components/ProgressBar";
import SaveStatus from "../components/SaveStatus";
import Tooltip from "../components/Tooltip";
import useSaveState from "../hooks/useSaveState";
import { getApplicationApi, saveStepApi } from "../services/applicationService";
import { ChevronRight, ChevronLeft, AlertCircle, ArrowRight, User2, MapPin, Fingerprint, CheckSquare, Loader2, Users, Phone } from "lucide-react";

const stepMeta = [
  { icon: User2, label: "Personal Details", color: "bg-blue-50 text-blue-600" },
  { icon: MapPin, label: "Address Details", color: "bg-violet-50 text-violet-600" },
  { icon: Users, label: "Family Details", color: "bg-pink-50 text-pink-600" },
  { icon: Fingerprint, label: "Identity & Emergency", color: "bg-amber-50 text-amber-600" },
  { icon: CheckSquare, label: "Review & Continue", color: "bg-emerald-50 text-emerald-600" },
];

const totalSteps = 5;

const stepFieldMap = {
  1: ["fullName", "dateOfBirth", "phone", "nationality"],
  2: ["addressLine1", "city", "state", "postalCode", "country"],
  3: ["fatherName", "motherName", "maritalStatus"],
  4: ["nationalId", "occupation", "emergencyContact"],
  5: [],
};

// Form animation variants
const formVariants = {
  enter: (direction) => ({
    x: direction > 0 ? 12 : -12,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction) => ({
    x: direction < 0 ? 12 : -12,
    opacity: 0,
  }),
};

function ApplicationFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState("");
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const autoSaveTimerRef = useRef(null);

  const { saveState, lastSavedAt, markSaving, markSaved } = useSaveState();

  const {
    register,
    handleSubmit,
    trigger,
    reset,
    getValues,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: {
      fullName: "",
      dateOfBirth: "",
      phone: "",
      nationality: "",
      addressLine1: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
      fatherName: "",
      motherName: "",
      spouseName: "",
      maritalStatus: "",
      nationalId: "",
      occupation: "",
      emergencyContact: "",
      reviewAccepted: false,
    },
  });

  const loadApplication = async () => {
    try {
      setLoading(true);
      const { data } = await getApplicationApi(id);
      const app = data.data.application;
      setStep(app.currentStep || 1);
      reset({
        fullName: app.personalDetails?.fullName || "",
        dateOfBirth: app.personalDetails?.dateOfBirth ? new Date(app.personalDetails.dateOfBirth).toISOString().split('T')[0] : "",
        phone: app.personalDetails?.phone || "",
        nationality: app.personalDetails?.nationality || "",
        addressLine1: app.addressDetails?.addressLine1 || "",
        city: app.addressDetails?.city || "",
        state: app.addressDetails?.state || "",
        postalCode: app.addressDetails?.postalCode || "",
        country: app.addressDetails?.country || "",
        fatherName: app.familyDetails?.fatherName || "",
        motherName: app.familyDetails?.motherName || "",
        spouseName: app.familyDetails?.spouseName || "",
        maritalStatus: app.familyDetails?.maritalStatus || "",
        nationalId: app.identityDetails?.nationalId || "",
        occupation: app.identityDetails?.occupation || "",
        emergencyContact: app.identityDetails?.emergencyContact || "",
        reviewAccepted: false,
      });
      markSaved(app.lastSavedAt);
    } catch (e) {
      setFormError(e?.response?.data?.message || "Could not load application form.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplication();
  }, [id]);

  const payloadByStep = useMemo(
    () => ({
      1: (v) => ({
        fullName: v.fullName,
        dateOfBirth: v.dateOfBirth,
        phone: v.phone,
        nationality: v.nationality,
      }),
      2: (v) => ({
        addressLine1: v.addressLine1,
        city: v.city,
        state: v.state,
        postalCode: v.postalCode,
        country: v.country,
      }),
      3: (v) => ({
        fatherName: v.fatherName,
        motherName: v.motherName,
        spouseName: v.spouseName,
        maritalStatus: v.maritalStatus,
      }),
      4: (v) => ({
        nationalId: v.nationalId,
        occupation: v.occupation,
        emergencyContact: v.emergencyContact,
      }),
      5: () => ({ review: true }),
    }),
    []
  );

  const saveCurrentStep = async (currentStep, values) => {
    markSaving();
    try {
      const { data } = await saveStepApi({
        applicationId: id,
        step: currentStep,
        payload: payloadByStep[currentStep](values),
      });
      markSaved(data.data.lastSavedAt);
    } catch (e) {
      // If auto-save validation fails (empty fields), silently ignore
      // Only show error on explicit next-step saves
      throw e;
    }
  };

  /* ── 30-second Auto-Save ─────────────────────────────────────────────── */
  const autoSave = useCallback(async () => {
    if (step === 5 || loading) return; // don't auto-save review step
    const values = getValues();
    const fields = stepFieldMap[step];
    const hasData = fields.some((f) => values[f]?.toString().trim());
    if (!hasData) return; // nothing to save

    try {
      await saveCurrentStep(step, values);
    } catch {
      // Auto-save failures are silent — user will see Saving... then it reverts
    }
  }, [step, loading, id]);

  useEffect(() => {
    // Set up 30-second auto-save interval
    autoSaveTimerRef.current = setInterval(autoSave, 30000);
    return () => clearInterval(autoSaveTimerRef.current);
  }, [autoSave]);

  const next = async () => {
    const fields = stepFieldMap[step];
    const valid = fields.length ? await trigger(fields) : true;
    if (!valid) return;

    try {
      setFormError("");
      const values = getValues();
      await saveCurrentStep(step, values);
      if (step < totalSteps) {
        setDirection(1);
        setStep((s) => s + 1);
      } else {
        navigate(`/application/${id}/documents`);
      }
    } catch (e) {
      setFormError(e?.response?.data?.message || "Save failed. Please check your inputs and retry.");
    }
  };

  const back = () => {
    setDirection(-1);
    setStep((s) => Math.max(1, s - 1));
  };

  const saveAndContinue = handleSubmit(next);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 size={28} className="animate-spin text-primary-500" />
        <p className="text-sm font-medium text-text-secondary">Loading your form...</p>
      </div>
    );
  }

  return (
    <StaggerContainer className="mx-auto max-w-3xl space-y-6">
      {/* Header & Progress */}
      <FadeIn>
        <GlassCard hover={false} className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              {(() => {
                const meta = stepMeta[step - 1];
                const Icon = meta.icon;
                return (
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.color}`}>
                    <Icon size={20} />
                  </span>
                );
              })()}
              <div>
                <h1 className="text-lg font-extrabold text-text-primary">{stepMeta[step - 1].label}</h1>
                <p className="text-xs text-text-secondary">Step {step} of {totalSteps} · Auto-saved every 30s</p>
              </div>
            </div>
            <SaveStatus state={saveState} lastSavedAt={lastSavedAt} />
          </div>
          <ProgressBar step={step} total={totalSteps} />
        </GlassCard>
      </FadeIn>

      {/* Form Content Wrapper */}
      <FadeIn>
        <div className="relative overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={formVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <GlassCard hover={false} className="p-6 md:p-8">
                
                {step === 1 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-primary-700">Personal Details</h2>
                      <Tooltip text="Use legal names exactly as on your identity proof." />
                    </div>
                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="md:col-span-2">
                         <FloatingInput 
                           id="fullName" 
                           label="Full Name" 
                           required
                           error={errors.fullName?.message}
                           {...register("fullName", { required: "Full name is required" })} 
                         />
                      </div>
                      <div className="md:col-span-2">
                         <div className="flex flex-col gap-1.5">
                            <label className="label">Date of Birth <span className="text-red-400">*</span></label>
                            <input 
                              type="date" 
                              className="input pt-[14px] pb-[14px] text-text-primary uppercase"
                              aria-label="Date of birth"
                              {...register("dateOfBirth", { required: "DOB is required" })} 
                            />
                            {errors.dateOfBirth?.message && (
                               <p className="text-xs text-red-500">{errors.dateOfBirth.message}</p>
                            )}
                         </div>
                      </div>
                      <FloatingInput 
                        id="phone" 
                        label="Phone Number" 
                        required
                        inputMode="numeric"
                        error={errors.phone?.message}
                        {...register("phone", { required: "Phone number is required" })} 
                      />
                      <FloatingInput 
                        id="nationality" 
                        label="Nationality" 
                        required
                        error={errors.nationality?.message}
                        {...register("nationality", { required: "Nationality is required" })} 
                      />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-bold text-primary-700">Address Details</h2>
                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="md:col-span-2">
                         <FloatingInput 
                           id="addressLine1" 
                           label="Address Line 1" 
                           required
                           error={errors.addressLine1?.message}
                           {...register("addressLine1", { required: "Address is required" })} 
                         />
                      </div>
                      <FloatingInput 
                        id="city" 
                        label="City" 
                        required
                        error={errors.city?.message}
                        {...register("city", { required: "City is required" })} 
                      />
                      <FloatingInput 
                        id="state" 
                        label="State" 
                        required
                        error={errors.state?.message}
                        {...register("state", { required: "State is required" })} 
                      />
                      <FloatingInput 
                        id="postalCode" 
                        label="Postal Code" 
                        required
                        inputMode="numeric"
                        error={errors.postalCode?.message}
                        {...register("postalCode", { required: "Postal code is required" })} 
                      />
                      <FloatingInput 
                        id="country" 
                        label="Country" 
                        required
                        error={errors.country?.message}
                        {...register("country", { required: "Country is required" })} 
                      />
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-primary-700">Family Details</h2>
                      <Tooltip text="Enter names as per official records. Spouse name is optional if unmarried." />
                    </div>
                    <div className="grid gap-5 md:grid-cols-2">
                      <FloatingInput 
                        id="fatherName" 
                        label="Father's Name" 
                        required
                        error={errors.fatherName?.message}
                        {...register("fatherName", { required: "Father's name is required" })} 
                      />
                      <FloatingInput 
                        id="motherName" 
                        label="Mother's Name" 
                        required
                        error={errors.motherName?.message}
                        {...register("motherName", { required: "Mother's name is required" })} 
                      />
                      <FloatingInput 
                        id="spouseName" 
                        label="Spouse's Name (if applicable)" 
                        error={errors.spouseName?.message}
                        {...register("spouseName")} 
                      />
                      <div>
                        <label className="label" htmlFor="maritalStatus">Marital Status <span className="text-red-400">*</span></label>
                        <select 
                          id="maritalStatus" 
                          className="input mt-1.5 appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M6%209L12%2015L18%209%22%20stroke%3D%22%23475569%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E')] bg-[length:1.25rem] bg-[right_1rem_center] bg-no-repeat"
                          aria-label="Marital status"
                          {...register("maritalStatus", { required: "Marital status is required" })}
                        >
                          <option value="">Select status</option>
                          <option value="Single">Single</option>
                          <option value="Married">Married</option>
                          <option value="Divorced">Divorced</option>
                          <option value="Widowed">Widowed</option>
                        </select>
                        {errors.maritalStatus?.message && (
                          <p className="mt-1.5 text-xs text-red-500">{errors.maritalStatus.message}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-primary-700">Identity & Emergency Contact</h2>
                      <Tooltip text="National ID: Aadhaar, PAN, Voter ID, or equivalent. Emergency contact should be a phone number of a family member." />
                    </div>
                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <FloatingInput 
                           id="nationalId" 
                           label="National ID Number" 
                           required
                           error={errors.nationalId?.message}
                           {...register("nationalId", { required: "National ID is required" })} 
                         />
                      </div>
                      <FloatingInput 
                         id="occupation" 
                         label="Occupation" 
                         required
                         error={errors.occupation?.message}
                         {...register("occupation", { required: "Occupation is required" })} 
                       />
                      <FloatingInput 
                         id="emergencyContact" 
                         label="Emergency Contact Phone" 
                         required
                         inputMode="tel"
                         error={errors.emergencyContact?.message}
                         {...register("emergencyContact", { required: "Emergency contact is required" })} 
                       />
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="space-y-6">
                    <h2 className="text-lg font-bold text-primary-700">Review and Continue</h2>
                    <p className="text-sm text-text-secondary leading-relaxed">
                      You can still edit details by going back. Once you continue to document upload, your form details will be saved. Please confirm below.
                    </p>

                    {/* Quick Summary */}
                    <div className="space-y-3">
                      {[
                        { title: "Personal", fields: [["Name", getValues("fullName")], ["Phone", getValues("phone")], ["Nationality", getValues("nationality")]] },
                        { title: "Address", fields: [["City", getValues("city")], ["State", getValues("state")], ["Country", getValues("country")]] },
                        { title: "Family", fields: [["Father", getValues("fatherName")], ["Mother", getValues("motherName")], ["Status", getValues("maritalStatus")]] },
                        { title: "Identity", fields: [["National ID", getValues("nationalId")], ["Occupation", getValues("occupation")]] },
                      ].map((section) => (
                        <div key={section.title} className="rounded-xl border border-border bg-surface-subtle p-4">
                          <p className="text-xs font-bold uppercase tracking-wider text-text-muted mb-2">{section.title}</p>
                          <div className="grid gap-1 sm:grid-cols-3">
                            {section.fields.map(([label, value]) => (
                              <div key={label}>
                                <span className="text-[10px] text-text-muted">{label}</span>
                                <p className="text-sm font-medium text-text-primary truncate">{value || "—"}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <label className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4 cursor-pointer hover:bg-surface-muted transition-colors">
                      <div className="mt-0.5 flex h-5 w-5 items-center justify-center">
                        <input 
                          type="checkbox" 
                          className="h-4 w-4 rounded border-border bg-transparent text-primary-600 focus:ring-1 focus:ring-primary-500 focus:ring-offset-0 outline-none" 
                          {...register("reviewAccepted", { required: "Please confirm before continuing" })} 
                        />
                      </div>
                      <span className="text-sm text-text-primary leading-tight">
                        I confirm the details entered across all steps are accurate to the best of my knowledge.
                      </span>
                    </label>
                    {errors.reviewAccepted && (
                      <p className="text-xs flex items-center gap-1.5 text-red-500">
                         <AlertCircle size={14} />
                         {errors.reviewAccepted.message}
                      </p>
                    )}
                  </div>
                )}

                {formError && (
                  <div className="mt-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    <AlertCircle size={16} />
                    {formError}
                  </div>
                )}

                <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
                  <Button
                    variant="ghost"
                    onClick={back}
                    disabled={step === 1}
                    className="gap-1.5"
                  >
                    <ChevronLeft size={16} />
                    Back
                  </Button>
                  <Button
                    onClick={saveAndContinue}
                    className="gap-2 px-6"
                  >
                    {step < totalSteps ? "Save & Next" : "Continue to Documents"}
                    {step < totalSteps ? <ChevronRight size={16} /> : <ArrowRight size={16} />}
                  </Button>
                </div>
                
              </GlassCard>
            </motion.div>
          </AnimatePresence>
        </div>
      </FadeIn>
    </StaggerContainer>
  );
}

export default ApplicationFormPage;
