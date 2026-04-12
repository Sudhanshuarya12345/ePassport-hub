/**
 * AppointmentPage – Professional scheduling with date, center dropdown,
 * time slot selection, and confirmation dialog.
 */
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { StaggerContainer, FadeIn } from "../components/ui/Motion";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import { bookAppointmentApi, getSlotsApi } from "../services/appointmentService";
import { getApplicationApi } from "../services/applicationService";
import { Calendar, Clock, MapPin, AlertCircle, CheckCircle2, X } from "lucide-react";

const APPOINTMENT_LEAD_DAYS = 7;

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getMinimumPreferredDate = () => {
  const now = new Date();
  const minDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + APPOINTMENT_LEAD_DAYS);
  return formatDateInput(minDate);
};

const passportOffices = [
  "City Passport Seva Kendra",
  "Regional Passport Office — Central",
  "Post Office Passport Seva Kendra",
  "Mini Passport Seva Kendra",
  "District Passport Cell",
];

function AppointmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [slots, setSlots] = useState([]);
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [center, setCenter] = useState("City Passport Seva Kendra");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const minimumPreferredDate = getMinimumPreferredDate();

  const isDateSelectable = (selectedDate) => {
    return Boolean(selectedDate) && selectedDate >= minimumPreferredDate;
  };

  useEffect(() => {
    const loadPage = async () => {
      try {
        const { data } = await getApplicationApi(id);
        const status = data?.data?.application?.status;

        if (status !== "Pending") {
          navigate(`/application/${id}/confirmation`, { replace: true });
          return;
        }

        const slotsResponse = await getSlotsApi();
        setSlots(slotsResponse.data.data || []);
      } catch (e) {
        setError(e?.response?.data?.message || "Could not load appointment page.");
      }
    };

    loadPage();
  }, [id, navigate]);

  const handleConfirmClick = () => {
    if (!date || !timeSlot) {
      setError("Please select both a preferred date and a time slot.");
      return;
    }

    if (!isDateSelectable(date)) {
      setError(`Preferred date must be at least ${APPOINTMENT_LEAD_DAYS} days from today.`);
      return;
    }

    setError("");
    setShowConfirmDialog(true);
  };

  const confirm = async () => {
    try {
      setLoading(true);
      setError("");
      setShowConfirmDialog(false);

      if (!isDateSelectable(date)) {
        throw new Error(`Preferred date must be at least ${APPOINTMENT_LEAD_DAYS} days from today.`);
      }

      await bookAppointmentApi({ applicationId: id, date, timeSlot, center });
      navigate(`/application/${id}/confirmation`);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Could not confirm appointment.");
    } finally {
      setLoading(false);
    }
  };

  /* Track completeness */
  const hasDate = !!date;
  const hasSlot = !!timeSlot;

  return (
    <StaggerContainer className="mx-auto max-w-2xl space-y-6">
      <FadeIn>
        <div className="text-center max-w-md mx-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary-700">
            <Calendar size={13} />
            Almost Done
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-text-primary">
            Schedule Your Verification
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Choose a date, center, and time for your in-person document check.
          </p>
        </div>
      </FadeIn>

      <FadeIn>
        <GlassCard hover={false} className="p-6 md:p-8 space-y-7">
          
          {/* Completion indicator */}
          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-subtle p-3">
            {[
              { label: "Date", done: hasDate },
              { label: "Center", done: true },
              { label: "Time Slot", done: hasSlot },
            ].map((item, i) => (
              <div key={item.label} className="flex items-center gap-1.5 text-xs font-medium">
                {i > 0 && <span className="text-border">—</span>}
                {item.done ? (
                  <CheckCircle2 size={14} className="text-emerald-500" />
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full border-2 border-border" />
                )}
                <span className={item.done ? "text-emerald-700" : "text-text-muted"}>{item.label}</span>
              </div>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="label mb-2 flex items-center gap-1.5" htmlFor="date">
                <Calendar size={14} className="text-primary-600" />
                Preferred Date <span className="text-red-400">*</span>
              </label>
              <input 
                id="date" type="date" className="input pt-3.5 pb-3.5 text-text-primary" 
                value={date} onChange={(e) => setDate(e.target.value)} 
                min={minimumPreferredDate}
                aria-label="Appointment date"
              />
              <p className="mt-1.5 text-xs text-text-muted">Earliest allowed date: {minimumPreferredDate}</p>
            </div>
            <div>
              <label className="label mb-2 flex items-center gap-1.5" htmlFor="center">
                <MapPin size={14} className="text-primary-600" />
                Processing Center <span className="text-red-400">*</span>
              </label>
              <select 
                id="center" 
                className="input pt-3.5 pb-3.5 text-text-primary appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M6%209L12%2015L18%209%22%20stroke%3D%22%23475569%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E')] bg-[length:1.25rem] bg-[right_1rem_center] bg-no-repeat" 
                value={center} 
                onChange={(e) => setCenter(e.target.value)}
                aria-label="Passport office center"
              >
                {passportOffices.map((office) => (
                  <option key={office} value={office} className="bg-surface text-text-primary">
                    {office}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-4 flex items-center justify-between">
              <label className="label m-0 flex items-center gap-1.5 text-sm">
                <Clock size={16} className="text-primary-600" />
                Select a Time Slot <span className="text-red-400">*</span>
              </label>
              <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                {slots.length} available
              </span>
            </div>
            
            <div className="grid gap-2.5 sm:grid-cols-3">
              {slots.map((slot, idx) => (
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={`relative flex items-center justify-center rounded-xl border-2 p-3.5 text-sm font-bold transition-all duration-200 ${
                    timeSlot === slot
                      ? "border-primary-500 bg-primary-50 text-primary-700 shadow-md"
                      : "border-border bg-surface text-text-secondary hover:border-primary-200 hover:bg-surface-subtle hover:text-text-primary"
                  }`}
                >
                  {timeSlot === slot && (
                    <motion.span
                      layoutId="selectedSlot"
                      className="absolute top-1.5 right-1.5"
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    >
                      <CheckCircle2 size={14} className="text-primary-600" />
                    </motion.span>
                  )}
                  {slot}
                </motion.button>
              ))}
            </div>
            {!slots.length && (
              <p className="text-sm italic text-text-muted w-full text-center py-6">Loading available slots...</p>
            )}
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{
                  height: { duration: 0.25, ease: [0.4, 0, 0.2, 1] },
                  opacity: { duration: 0.15 },
                }}
                style={{ overflow: "hidden" }}
              >
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  <AlertCircle size={16} /> {error}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="pt-4 border-t border-border">
            <Button
              disabled={loading || !date || !timeSlot}
              onClick={handleConfirmClick}
              className="w-full py-3.5 text-base shadow-md"
            >
              {loading ? "Confirming Schedule..." : "Confirm Appointment"}
            </Button>
            <p className="mt-3 text-center text-xs text-text-muted">
              Arrive 15 minutes early. Slot times subject to queue.
            </p>
          </div>
        </GlassCard>
      </FadeIn>

      {/* ── Confirmation Dialog ─────────────────────────────────────────── */}
      <AnimatePresence>
        {showConfirmDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
            onClick={() => setShowConfirmDialog(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-elevated"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-text-primary">Confirm Booking</h2>
                <button
                  onClick={() => setShowConfirmDialog(false)}
                  className="rounded-lg p-1.5 text-text-muted hover:bg-surface-subtle hover:text-text-primary transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <p className="text-sm text-text-secondary mb-4">
                Please verify your appointment details:
              </p>

              <div className="space-y-2.5 rounded-xl border border-border bg-surface-subtle p-4 text-sm">
                <div className="flex items-center gap-2 text-text-primary">
                  <Calendar size={14} className="text-primary-600" />
                  <span className="font-medium">{new Date(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <div className="flex items-center gap-2 text-text-primary">
                  <Clock size={14} className="text-primary-600" />
                  <span className="font-medium">{timeSlot}</span>
                </div>
                <div className="flex items-center gap-2 text-text-primary">
                  <MapPin size={14} className="text-primary-600" />
                  <span className="font-medium">{center}</span>
                </div>
              </div>

              <div className="mt-5 flex gap-3">
                <Button
                  variant="ghost"
                  onClick={() => setShowConfirmDialog(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirm}
                  className="flex-1 shadow-md"
                >
                  Confirm & Continue
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </StaggerContainer>
  );
}

export default AppointmentPage;
