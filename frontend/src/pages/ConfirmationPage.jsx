/**
 * ConfirmationPage – Final view with application ID, full summary, status,
 * "What happens next?" section, copy ID, download PDF, and action buttons.
 */
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { StaggerContainer, FadeIn } from "../components/ui/Motion";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import { getApplicationApi, submitApplicationApi } from "../services/applicationService";
import { exportPdfApi } from "../services/exportService";
import { downloadBlob } from "../utils/downloadBlob";
import { 
  PartyPopper, 
  CheckCircle2, 
  Download, 
  LayoutDashboard, 
  AlertCircle,
  FileBadge2,
  Calendar,
  Clock,
  MapPin,
  Loader2,
  Copy,
  ArrowRight,
  Clipboard,
  Shield,
} from "lucide-react";

function ConfirmationPage() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [appointment, setAppointment] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getApplicationApi(id)
      .then((res) => {
        setApp(res.data.data.application);
        setAppointment(res.data.data.appointment);
      })
      .catch((e) => setError(e?.response?.data?.message || "Failed to load application details."));
  }, [id]);

  const submit = async () => {
    try {
      setSubmitting(true);
      setError("");
      const { data } = await submitApplicationApi({ applicationId: id });
      setApp(data.data);
    } catch (e) {
      setError(e?.response?.data?.message || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const download = async () => {
    try {
      const { data } = await exportPdfApi(id);
      downloadBlob(data, `passflow-${id}.pdf`);
    } catch {
      setError("PDF download failed. Please try again.");
    }
  };

  const copyId = () => {
    navigator.clipboard.writeText(id).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <StaggerContainer className="mx-auto max-w-2xl space-y-6">
      <FadeIn>
        <GlassCard hover={false} className="overflow-hidden">
          {/* ── Success Banner ──────────────────────────────────────────── */}
          <div className={`relative px-8 py-10 text-center ${
            app?.status === "Submitted" 
              ? "bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700" 
              : "bg-gradient-to-br from-primary-600 via-primary-700 to-accent-600"
          }`}>
            {/* Decorative circles */}
            <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-white/10 blur-xl" />
            <div className="absolute -bottom-6 -left-6 h-24 w-24 rounded-full bg-white/10 blur-xl" />

            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
              className="relative z-10 mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm"
            >
              {app?.status === "Submitted" ? (
                <CheckCircle2 size={32} className="text-white" />
              ) : (
                <PartyPopper size={32} className="text-white" />
              )}
            </motion.div>

            <h1 className="relative z-10 text-2xl font-extrabold tracking-tight text-white">
              {app?.status === "Submitted" ? "Application Submitted!" : "Almost There!"}
            </h1>
            <p className="relative z-10 mt-2 text-sm text-white/80 max-w-sm mx-auto">
              {app?.status === "Submitted" 
                ? "Your application is under review. Download your PDF confirmation below."
                : "Review your details below and finalize your submission."}
            </p>
          </div>

          {/* ── Details Card ───────────────────────────────────────────── */}
          <div className="p-6 md:p-8 space-y-6">

            {/* Application ID */}
            <div className="rounded-xl border border-border bg-surface-subtle p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Application ID</p>
              <div className="mt-1.5 flex items-center gap-2">
                <FileBadge2 size={18} className="text-primary-500" />
                <p className="font-mono text-lg font-bold tracking-wider text-text-primary">{id}</p>
                <button
                  onClick={copyId}
                  className="ml-auto flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text-secondary transition-all hover:border-primary-200 hover:text-primary-600"
                >
                  {copied ? <CheckCircle2 size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  {copied ? "Copied!" : "Copy ID"}
                </button>
              </div>
              
              <div className="flex items-center gap-2 mt-2">
                {app?.status === "Submitted" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
                    Submitted
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                    <span className="flex h-2 w-2 rounded-full bg-amber-400" />
                    Pending
                  </span>
                )}
              </div>
            </div>

            {/* ── Application Summary ───────────────────────────────────── */}
            {app && (
              <div className="space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-text-muted">Application Summary</h2>
                {[
                  {
                    title: "Personal Details",
                    items: [
                      ["Full Name", app.personalDetails?.fullName],
                      ["Date of Birth", app.personalDetails?.dateOfBirth],
                      ["Phone", app.personalDetails?.phone],
                      ["Nationality", app.personalDetails?.nationality],
                    ],
                  },
                  {
                    title: "Address",
                    items: [
                      ["Address", app.addressDetails?.addressLine1],
                      ["City / State", `${app.addressDetails?.city || "—"}, ${app.addressDetails?.state || "—"}`],
                      ["Postal Code", app.addressDetails?.postalCode],
                      ["Country", app.addressDetails?.country],
                    ],
                  },
                  {
                    title: "Family Details",
                    items: [
                      ["Father's Name", app.familyDetails?.fatherName],
                      ["Mother's Name", app.familyDetails?.motherName],
                      ["Spouse", app.familyDetails?.spouseName || "N/A"],
                      ["Marital Status", app.familyDetails?.maritalStatus],
                    ],
                  },
                  {
                    title: "Identity & Emergency",
                    items: [
                      ["National ID", app.identityDetails?.nationalId],
                      ["Occupation", app.identityDetails?.occupation],
                      ["Emergency Contact", app.identityDetails?.emergencyContact],
                    ],
                  },
                ].map((section) => (
                  <div key={section.title} className="rounded-xl border border-border bg-surface-subtle p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-2">{section.title}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {section.items.map(([label, value]) => (
                        <div key={label}>
                          <span className="text-[10px] text-text-muted">{label}</span>
                          <p className="text-sm font-medium text-text-primary">{value || "—"}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Appointment Details */}
            {appointment && (
              <div className="rounded-xl border border-border bg-surface-subtle p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-3">Appointment Details</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50">
                      <Calendar size={15} className="text-primary-600" />
                    </span>
                    <div>
                      <p className="text-xs text-text-muted">Date</p>
                      <p className="text-sm font-semibold text-text-primary">
                        {new Date(appointment.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50">
                      <Clock size={15} className="text-violet-600" />
                    </span>
                    <div>
                      <p className="text-xs text-text-muted">Time</p>
                      <p className="text-sm font-semibold text-text-primary">{appointment.timeSlot}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50">
                      <MapPin size={15} className="text-amber-600" />
                    </span>
                    <div>
                      <p className="text-xs text-text-muted">Center</p>
                      <p className="text-sm font-semibold text-text-primary">{appointment.center || "PSK"}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── What Happens Next? ────────────────────────────────────── */}
            {app?.status === "Submitted" && (
              <div className="rounded-xl border border-primary-200 bg-primary-50/50 p-5">
                <h3 className="text-sm font-bold text-primary-700 mb-3 flex items-center gap-2">
                  <ArrowRight size={16} />
                  What Happens Next?
                </h3>
                <ol className="space-y-2.5">
                  {[
                    { step: "1", text: "Your application will be reviewed within 3–5 business days." },
                    { step: "2", text: "Visit the passport office on your appointment date with original documents." },
                    { step: "3", text: "After verification, your passport will be dispatched within 7–10 days." },
                    { step: "4", text: "Track your status anytime from the Dashboard." },
                  ].map((item) => (
                    <li key={item.step} className="flex items-start gap-3 text-sm text-text-secondary">
                      <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                        {item.step}
                      </span>
                      {item.text}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Error */}
            {error && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
              >
                <AlertCircle size={16} />
                {error}
              </motion.div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch gap-3 pt-2">
              {app?.status !== "Submitted" && (
                <Button
                  onClick={submit}
                  disabled={submitting}
                  className="flex-1 gap-2 py-3 shadow-md"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      Finalize & Submit
                    </>
                  )}
                </Button>
              )}
              
              <Button variant="secondary" onClick={download} className="flex-1 gap-2">
                <Download size={16} />
                Download PDF
              </Button>
              
              <Link to="/dashboard" className="flex-1">
                <Button variant="ghost" className="w-full gap-2">
                  <LayoutDashboard size={16} />
                  Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </GlassCard>
      </FadeIn>
    </StaggerContainer>
  );
}

export default ConfirmationPage;
