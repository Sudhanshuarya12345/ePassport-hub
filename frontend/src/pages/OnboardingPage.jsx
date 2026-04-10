/**
 * OnboardingPage – Professional introduction with timeline cards, requirements,
 * and a clear CTA. Step info with time indicators and visual connectors.
 * Skip option for returning users.
 */
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { StaggerContainer, FadeIn } from "../components/ui/Motion";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import Tooltip from "../components/Tooltip";
import {
  ClipboardList,
  Upload,
  CalendarCheck,
  Clock,
  ArrowRight,
  CheckCircle2,
  FileText,
  Image,
  MapPin,
  SkipForward,
} from "lucide-react";

const steps = [
  {
    icon: ClipboardList,
    title: "Fill Your Details",
    text: "Complete 5 short sections: Personal info, Address, Family details, Identity, and a final Review.",
    time: "~5 min",
    color: "bg-blue-50 text-blue-600 border-blue-200",
    accent: "bg-blue-500",
  },
  {
    icon: Upload,
    title: "Upload Documents",
    text: "Upload your passport photo, ID proof, and address proof. A smart checklist guides you.",
    time: "~3 min",
    color: "bg-violet-50 text-violet-600 border-violet-200",
    accent: "bg-violet-500",
  },
  {
    icon: CalendarCheck,
    title: "Book & Confirm",
    text: "Choose a passport office, pick a date and time slot, then submit your application.",
    time: "~2 min",
    color: "bg-emerald-50 text-emerald-600 border-emerald-200",
    accent: "bg-emerald-500",
  },
];

const documents = [
  { icon: Image, name: "Passport Photo", desc: "Clear, recent photo", required: true },
  { icon: FileText, name: "ID Proof", desc: "Aadhaar / PAN / Voter ID", required: true },
  { icon: MapPin, name: "Address Proof", desc: "Utility bill / Bank statement", required: true },
  { icon: FileText, name: "Birth Certificate", desc: "Optional supporting doc", required: false },
];

function OnboardingPage() {
  return (
    <StaggerContainer className="space-y-8">
      {/* ── Welcome Header ─────────────────────────────────────────────── */}
      <FadeIn>
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary-700">
            <Clock size={13} />
            Takes ~10 minutes
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-text-primary">
            How Your Application Works
          </h1>
          <p className="mt-3 text-sm text-text-secondary max-w-lg mx-auto leading-relaxed">
            Three simple stages from start to submission. Everything auto-saves, so you can pause anytime and continue later.
          </p>
          {/* Skip option for returning users */}
          <Link
            to="/dashboard"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-primary-600 transition-colors"
          >
            <SkipForward size={13} />
            Already know the process? Skip to Dashboard
          </Link>
        </div>
      </FadeIn>

      {/* ── Timeline Steps ─────────────────────────────────────────────── */}
      <div className="grid gap-5 md:grid-cols-3">
        {steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <FadeIn key={step.title}>
              <GlassCard className="group relative h-full p-6">
                {/* Step number badge */}
                <div className={`absolute top-5 right-5 flex h-7 w-7 items-center justify-center rounded-full ${step.accent} text-xs font-bold text-white shadow-sm`}>
                  {index + 1}
                </div>

                <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl border ${step.color} transition-transform duration-300 group-hover:scale-110`}>
                  <Icon size={22} />
                </div>

                <h2 className="text-lg font-bold text-text-primary">
                  {step.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                  {step.text}
                </p>

                <div className="mt-4 flex items-center gap-1.5 text-xs text-text-muted">
                  <Clock size={12} />
                  {step.time}
                </div>
              </GlassCard>
            </FadeIn>
          );
        })}
      </div>

      {/* ── Document Requirements ──────────────────────────────────────── */}
      <FadeIn>
        <GlassCard hover={false} className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
              📎 What You'll Need
              <Tooltip text="Accepted files: JPG, PNG, PDF. Max file size: 5MB each. Birth certificate is optional." />
            </h2>
          </div>
          
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {documents.map((doc, i) => {
              const Icon = doc.icon;
              return (
                <motion.div
                  key={doc.name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.06 }}
                  className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-3.5"
                >
                  <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary-50">
                    <Icon size={15} className="text-primary-600" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-text-primary flex items-center gap-1.5">
                      {doc.name}
                      {doc.required && <span className="text-[8px] font-bold uppercase tracking-wider text-red-400">*</span>}
                    </p>
                    <p className="text-xs text-text-muted">{doc.desc}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </GlassCard>
      </FadeIn>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <FadeIn>
        <div className="flex flex-col items-center gap-4 py-4">
          <Link to="/application/start">
            <Button className="gap-2 px-8 py-3.5 text-base shadow-lg hover:shadow-xl transition-shadow">
              Start Application
              <ArrowRight size={18} />
            </Button>
          </Link>
          <p className="text-xs text-text-muted">
            You can save and continue later. No pressure.
          </p>
        </div>
      </FadeIn>
    </StaggerContainer>
  );
}

export default OnboardingPage;
