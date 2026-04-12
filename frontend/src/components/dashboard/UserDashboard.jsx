/**
 * DashboardPage – Main dashboard with application list, status tracking,
 * welcome greeting, smart suggestion, skeleton loading, PDF export,
 * last login display, status timeline, and notifications.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { StaggerContainer, FadeIn } from "../ui/Motion";
import GlassCard from "../ui/GlassCard";
import Button from "../ui/Button";
import Skeleton from "../ui/Skeleton";
import StatusBadge from "../StatusBadge";
import { listApplicationsApi } from "../../services/applicationService";
import { exportPdfApi } from "../../services/exportService";
import { downloadBlob } from "../../utils/downloadBlob";
import { useAuth } from "../../context/AuthContext";
import {
  PlusCircle,
  Download,
  ArrowRight,
  Sparkles,
  FileText,
  Clock,
  AlertCircle,
  TrendingUp,
  CheckCircle2,
  TimerIcon,
  Bell,
  Calendar,
  Shield,
} from "lucide-react";

/* ── Status Timeline Component ──────────────────────────────────────────── */
function StatusTimeline({ status }) {
  const stages = [
    { key: "Pending", label: "Draft" },
    { key: "Submitted", label: "Submitted" },
    { key: "Under Review", label: "Under Review" },
    { key: "Approved", label: "Approved" },
  ];

  const statusOrder = { Pending: 0, Submitted: 1, "Under Review": 2, Approved: 3, Rejected: -1 };
  const currentIndex = statusOrder[status] ?? 0;

  if (status === "Rejected") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
        <AlertCircle size={14} />
        Application rejected — please contact support.
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {stages.map((stage, i) => {
        const isDone = i <= currentIndex;
        const isCurrent = i === currentIndex;
        return (
          <div key={stage.key} className="flex items-center gap-1">
            {i > 0 && (
              <div className={`h-0.5 w-4 sm:w-8 rounded ${isDone ? "bg-emerald-400" : "bg-border"}`} />
            )}
            <div className="flex flex-col items-center">
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 text-[8px] font-bold transition-colors ${
                  isDone
                    ? "border-emerald-400 bg-emerald-50 text-emerald-600"
                    : "border-border bg-surface text-text-muted"
                } ${isCurrent ? "ring-2 ring-emerald-200" : ""}`}
              >
                {isDone ? "✓" : i + 1}
              </div>
              <span className={`mt-1 text-[9px] font-medium ${isDone ? "text-emerald-600" : "text-text-muted"}`}>
                {stage.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function UserDashboard() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await listApplicationsApi();
      setApplications(data.data || []);
    } catch (e) {
      setError(e?.response?.data?.message || "Could not load applications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDownload = async (id) => {
    try {
      const { data } = await exportPdfApi(id);
      downloadBlob(data, `passflow-${id}.pdf`);
    } catch {
      // Silently handle — PDF download errors are non-critical
    }
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const pendingApp = applications.find((a) => a.status === "Pending");
  const totalCount = applications.length;
  const pendingCount = applications.filter((a) => a.status === "Pending").length;
  const submittedCount = applications.filter((a) => a.status === "Submitted" || a.status === "Under Review").length;
  const approvedCount = applications.filter((a) => a.status === "Approved").length;

  return (
    <StaggerContainer className="space-y-6">
      {/* ── Welcome Header ─────────────────────────────────────────────── */}
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-text-primary">
              {greeting}, {user?.name || "there"} 👋
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Manage your passport applications in one place.
            </p>
            {user?.lastLoginAt && (
              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-text-muted">
                <Clock size={11} />
                Last login: {new Date(user.lastLoginAt).toLocaleString()}
              </p>
            )}
          </div>
          <Link to="/application/start">
            <Button className="gap-2 shadow-md">
              <PlusCircle size={16} />
              New Application
            </Button>
          </Link>
        </div>
      </FadeIn>

      {/* ── Notifications ─────────────────────────────────────────────── */}
      <FadeIn>
        <div className="space-y-2">
          {applications.some((a) => a.status === "Submitted") && (
            <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
              <Bell size={16} className="flex-shrink-0" />
              <span>
                <strong>Status Update:</strong> Your submitted application is being processed. Estimated review time: 3–5 business days.
              </span>
            </div>
          )}
          {applications.some((a) => a.status === "Approved") && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <CheckCircle2 size={16} className="flex-shrink-0" />
              <span>
                <strong>Congratulations!</strong> Your passport application has been approved. Please attend your appointment.
              </span>
            </div>
          )}
        </div>
      </FadeIn>

      {/* ── Quick Stats Row ────────────────────────────────────────────── */}
      {totalCount > 0 && (
        <FadeIn>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Total", value: totalCount, icon: FileText, color: "text-primary-600 bg-primary-50" },
              { label: "Pending", value: pendingCount, icon: TimerIcon, color: "text-amber-600 bg-amber-50" },
              { label: "In Progress", value: submittedCount, icon: TrendingUp, color: "text-blue-600 bg-blue-50" },
              { label: "Approved", value: approvedCount, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50" },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <GlassCard key={stat.label} hover={false} className="p-4">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.color}`}>
                      <Icon size={16} />
                    </span>
                    <div>
                      <p className="text-xl font-extrabold text-text-primary">{stat.value}</p>
                      <p className="text-[11px] font-medium text-text-muted">{stat.label}</p>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </FadeIn>
      )}

      {/* ── Smart Suggestion ──────────────────────────────────────────── */}
      <AnimatePresence>
        {pendingApp && (
          <FadeIn>
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
              transition={{
                height: { duration: 0.25, ease: [0.4, 0, 0.2, 1] },
                opacity: { duration: 0.2 },
              }}
              style={{ overflow: "hidden" }}
              className="flex items-center gap-4 rounded-2xl border border-primary-200 bg-gradient-to-r from-primary-50 to-accent-400/5 p-5"
            >
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-100">
                <Sparkles size={20} className="text-primary-600" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-text-primary">
                  Continue your application
                </p>
                <p className="text-xs text-text-secondary mt-0.5">
                  Pick up right where you left off — your progress is saved.
                </p>
              </div>
              <Link to={`/application/${pendingApp._id}/form`}>
                <Button className="gap-1.5 text-sm shadow-sm flex-shrink-0">
                  Resume
                  <ArrowRight size={14} />
                </Button>
              </Link>
            </motion.div>
          </FadeIn>
        )}
      </AnimatePresence>

      {/* ── Applications List ──────────────────────────────────────────── */}
      <FadeIn>
        <GlassCard hover={false} className="p-6">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <FileText size={18} className="text-primary-600" />
            Your Applications
          </h2>

          {loading && (
            <div className="mt-4 space-y-3">
              <Skeleton.Card />
              <Skeleton.Card />
            </div>
          )}

          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
            >
              <AlertCircle size={16} />
              {error}
            </motion.div>
          )}

          {!loading && !applications.length && (
            <div className="mt-6 text-center py-12">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-subtle">
                <FileText size={28} className="text-text-muted/40" />
              </div>
              <p className="text-base font-semibold text-text-primary">No applications yet</p>
              <p className="mt-1 text-sm text-text-secondary">
                Create your first passport application to get started.
              </p>
              <Link to="/application/start" className="mt-5 inline-block">
                <Button className="gap-2 text-sm shadow-md">
                  <PlusCircle size={14} />
                  Start Application
                </Button>
              </Link>
            </div>
          )}

          <div className="mt-4 space-y-3">
            <AnimatePresence>
              {applications.map((app, index) => (
                <motion.article
                  key={app._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="group rounded-xl border border-border bg-surface p-5 transition-all duration-300 hover:border-primary-200 hover:shadow-card"
                >
                  <div className="md:flex md:items-center md:justify-between gap-4">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted">
                        Application ID
                      </p>
                      <div className="flex items-center gap-2">
                         <p className="font-mono text-sm font-semibold text-primary-600">
                           PAS-{app._id.substring(0, 8).toUpperCase()}
                         </p>
                         <StatusBadge status={app.status} />
                      </div>
                      <p className="flex items-center gap-1.5 text-xs text-text-secondary mt-1">
                        <Clock size={12} />
                        Last saved: {new Date(app.lastSavedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="mt-3 md:mt-0 flex flex-col items-start md:items-end gap-3">
                      {/* Status Timeline */}
                      <StatusTimeline status={app.status} />
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={app.status === "Pending" ? `/application/${app._id}/form` : `/application/${app._id}/confirmation`}>
                          <Button variant="secondary" className="gap-1.5 text-xs">
                            <ArrowRight size={14} />
                            {app.status === "Pending" ? "Resume" : "View"}
                          </Button>
                        </Link>
                        {app.status === "Pending" && (
                          <Link to={`/application/${app._id}/appointment`}>
                            <Button variant="ghost" className="gap-1.5 text-xs">
                              <Calendar size={14} />
                              Appointment
                            </Button>
                          </Link>
                        )}
                        <Button
                          variant="ghost"
                          className="gap-1.5 text-xs"
                          onClick={() => handleDownload(app._id)}
                        >
                          <Download size={14} />
                          PDF
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
        </GlassCard>
      </FadeIn>
    </StaggerContainer>
  );
}

export default UserDashboard;
