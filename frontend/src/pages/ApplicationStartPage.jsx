/**
 * ApplicationStartPage – CTA to begin a new application.
 * ALL original logic preserved: createApplicationApi, navigate to form, error/loading states.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createApplicationApi } from "../services/applicationService";
import { motion } from "framer-motion";
import { StaggerContainer, FadeIn } from "../components/ui/Motion";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import {
  ClipboardList,
  Upload,
  CalendarCheck,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

const phases = [
  { icon: ClipboardList, label: "Fill 4 short sections", detail: "Personal, Address, Identity, Review" },
  { icon: Upload, label: "Upload documents", detail: "Photo, ID proof, address proof" },
  { icon: CalendarCheck, label: "Book appointment", detail: "Choose date and time slot" },
  { icon: CheckCircle2, label: "Submit & download", detail: "Get PDF confirmation" },
];

function ApplicationStartPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  /* ── Start application – exact same logic ────────────────────────── */
  const startApplication = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await createApplicationApi();
      navigate(`/application/${data.data._id}/form`);
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to start application.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <StaggerContainer className="mx-auto max-w-2xl space-y-6">
      <FadeIn>
        <GlassCard hover={false} className="p-8 text-center">
          {/* Icon */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
            className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-600 shadow-md"
          >
            <span className="text-2xl font-black text-white">P</span>
          </motion.div>

          <h1 className="text-2xl font-extrabold text-text-primary">
            Start New Passport Application
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-text-secondary">
            PassFlow will guide you through 4 short steps, then help you upload
            docs and book your appointment. Everything auto-saves.
          </p>

          {/* Phase timeline – horizontal on md+ */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {phases.map((phase, i) => {
              const Icon = phase.icon;
              return (
                <motion.div
                  key={phase.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  className="flex items-center gap-3 rounded-xl border border-border bg-surface-subtle p-3 text-left"
                >
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-primary-50">
                    <Icon size={16} className="text-primary-600" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-text-primary">{phase.label}</p>
                    <p className="text-xs text-text-secondary">{phase.detail}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
            >
              <AlertCircle size={16} />
              {error}
            </motion.div>
          )}

          {/* CTA */}
          <Button
            onClick={startApplication}
            disabled={loading}
            className="mt-6 gap-2 px-6 py-3 text-sm"
          >
            {loading ? "Creating..." : "Begin Step-by-Step Form"}
            {!loading && <ArrowRight size={16} />}
          </Button>
        </GlassCard>
      </FadeIn>
    </StaggerContainer>
  );
}

export default ApplicationStartPage;
