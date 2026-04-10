/**
 * HomePage – Premium landing page with a balanced hero, feature grid,
 * trust section, and footer. Staggered animations with visual hierarchy.
 */
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { StaggerContainer, FadeIn } from "../components/ui/Motion";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import {
  Shield,
  Zap,
  FileCheck,
  Calendar,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  BookOpen,
} from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Step-by-Step Flow",
    text: "Break complex forms into 4 easy steps. No more intimidating long forms.",
    colorBg: "bg-blue-50",
    colorIcon: "text-blue-600",
    colorBorder: "group-hover:border-blue-200",
  },
  {
    icon: Shield,
    title: "Auto-Save & Sync",
    text: 'Your progress is saved automatically. See "Saving..." and "Saved" in real time.',
    colorBg: "bg-emerald-50",
    colorIcon: "text-emerald-600",
    colorBorder: "group-hover:border-emerald-200",
  },
  {
    icon: FileCheck,
    title: "Smart Documents",
    text: "Upload checklist with clear status. Know exactly what's missing before submission.",
    colorBg: "bg-violet-50",
    colorIcon: "text-violet-600",
    colorBorder: "group-hover:border-violet-200",
  },
  {
    icon: Calendar,
    title: "Easy Booking",
    text: "Pick a passport office, date, and time slot — all in one smooth experience.",
    colorBg: "bg-amber-50",
    colorIcon: "text-amber-600",
    colorBorder: "group-hover:border-amber-200",
  },
];

const trustBadges = [
  "End-to-end encrypted",
  "GDPR compliant",
  "Auto-saved in real time",
  "PDF export included",
];

function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* ── Decorative Background ────────────────────────────────────── */}
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <div className="absolute -top-40 right-0 h-[600px] w-[600px] rounded-full bg-primary-100/50 blur-[120px]" />
        <div className="absolute bottom-0 -left-40 h-[400px] w-[400px] rounded-full bg-accent-400/10 blur-[100px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-[800px] rounded-full bg-primary-50/30 blur-[100px]" />
      </div>

      {/* ── Minimal Navbar for Landing ──────────────────────────────── */}
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-sm font-black text-white shadow-md">
            P
          </span>
          <span className="text-text-primary">
            Pass<span className="text-gradient">Flow</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="hidden text-sm font-semibold text-text-secondary hover:text-primary-600 transition-colors sm:block link-hover"
          >
            Log in
          </Link>
          <Link to="/login">
            <Button className="gap-1.5 text-sm shadow-md">
              Get Started
              <ArrowRight size={15} />
            </Button>
          </Link>
        </div>
      </header>

      {/* ── Hero Section ───────────────────────────────────────────────── */}
      <section className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-12 pb-20 lg:pt-20 lg:pb-28">
        <StaggerContainer className="grid w-full items-center gap-12 lg:grid-cols-2 lg:gap-20">
          {/* Left: Copy */}
          <div className="flex flex-col justify-center space-y-7">
            <FadeIn>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50/80 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary-700 backdrop-blur-sm">
                <Sparkles size={14} className="text-primary-500" />
                Passport Application Redesigned
              </span>
            </FadeIn>

            <FadeIn>
              <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-text-primary sm:text-5xl lg:text-[3.5rem]">
                Your passport,{" "}
                <span className="text-gradient">
                  simplified.
                </span>
              </h1>
            </FadeIn>

            <FadeIn>
              <p className="max-w-lg text-lg leading-relaxed text-text-secondary">
                A guided, step-by-step journey with auto-save, clear validation,
                document upload, appointment booking, and instant PDF export.
              </p>
            </FadeIn>

            <FadeIn>
              <div className="flex flex-wrap items-center gap-4">
                <Link to="/login">
                  <Button className="gap-2 px-7 py-3.5 text-base shadow-lg hover:shadow-xl transition-shadow">
                    Start Application
                    <ArrowRight size={18} />
                  </Button>
                </Link>
                <Link
                  to="/onboarding"
                  className="flex items-center gap-1.5 text-sm font-semibold text-text-secondary hover:text-primary-600 transition-colors"
                >
                  <BookOpen size={16} />
                  Learn how it works
                </Link>
              </div>
            </FadeIn>

            {/* Trust badges */}
            <FadeIn>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 border-t border-border">
                {trustBadges.map((badge) => (
                  <span key={badge} className="flex items-center gap-1.5 text-xs text-text-muted">
                    <CheckCircle2 size={13} className="text-emerald-500" />
                    {badge}
                  </span>
                ))}
              </div>
            </FadeIn>
          </div>

          {/* Right: Feature Cards in 2x2 grid */}
          <div className="flex flex-col justify-center">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {features.map((feat, i) => {
                const Icon = feat.icon;
                return (
                  <FadeIn key={feat.title}>
                    <motion.div
                      whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
                      className={`group relative h-full overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-card transition-all duration-300 hover:shadow-card-hover ${feat.colorBorder}`}
                    >
                      {/* Subtle gradient accent on top */}
                      <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-2xl ${feat.colorBg}`} />
                      
                      <div className={`mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl ${feat.colorBg} ${feat.colorIcon} transition-transform duration-300 group-hover:scale-110`}>
                        <Icon size={22} />
                      </div>
                      <h3 className="text-sm font-bold text-text-primary group-hover:text-primary-700 transition-colors">
                        {feat.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
                        {feat.text}
                      </p>
                    </motion.div>
                  </FadeIn>
                );
              })}
            </div>
          </div>
        </StaggerContainer>
      </section>

      {/* ── Stats Section ──────────────────────────────────────────────── */}
      <section className="relative z-10 border-t border-border bg-surface/60 backdrop-blur-sm">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-6 px-4 py-14 sm:grid-cols-4">
          {[
            { value: "4", label: "Simple Steps", icon: "📋" },
            { value: "~10m", label: "To Complete", icon: "⏱️" },
            { value: "100%", label: "Auto-Saved", icon: "☁️" },
            { value: "PDF", label: "Instant Export", icon: "📄" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <p className="text-sm">{stat.icon}</p>
              <p className="mt-1 text-3xl font-extrabold text-gradient">{stat.value}</p>
              <p className="mt-1 text-xs font-medium text-text-secondary">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className="relative z-10 border-t border-border bg-surface-muted">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-text-muted">
          <p>© {new Date().getFullYear()} PassFlow. All rights reserved.</p>
          <div className="flex gap-5">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Contact</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
