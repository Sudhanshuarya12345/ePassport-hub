/**
 * SaveStatus – real-time sync indicator.
 * Displays "Saving...", "Saved", or "Not saved yet" with clean styling.
 */
import { motion, AnimatePresence } from "framer-motion";
import { Cloud, CloudOff, Loader2 } from "lucide-react";

function SaveStatus({ state, lastSavedAt }) {
  const config = {
    saving: {
      icon: <Loader2 size={14} className="animate-spin text-amber-500" />,
      text: "Saving...",
      textColor: "text-amber-600",
    },
    saved: {
      icon: <Cloud size={14} className="text-emerald-500" />,
      text: "Saved",
      textColor: "text-emerald-600",
    },
    idle: {
      icon: <CloudOff size={14} className="text-text-muted" />,
      text: "Not saved yet",
      textColor: "text-text-muted",
    },
  };

  const c = config[state] || config.idle;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={state}
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 4 }}
        transition={{ duration: 0.2 }}
        className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5"
        aria-live="polite"
      >
        {c.icon}
        <span className={`text-xs font-medium ${c.textColor}`}>{c.text}</span>
        {lastSavedAt && state === "saved" && (
          <span className="text-[10px] text-text-muted">
            at {new Date(lastSavedAt).toLocaleTimeString()}
          </span>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

export default SaveStatus;
