/**
 * Tooltip – animated tooltip with Framer Motion enter/exit.
 * Dark tooltip on light background – standard UX pattern.
 */
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HelpCircle } from "lucide-react";

function Tooltip({ text }) {
  const [show, setShow] = useState(false);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
    >
      <button
        type="button"
        className="inline-flex items-center justify-center rounded-full text-text-muted hover:text-primary-600 transition-colors"
        aria-label="Help"
        tabIndex={0}
      >
        <HelpCircle size={16} />
      </button>

      <AnimatePresence>
        {show && (
          <motion.span
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute left-1/2 top-full z-30 mt-2 w-60 -translate-x-1/2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-[11px] leading-relaxed text-slate-100 shadow-lg"
            role="tooltip"
          >
            {/* Arrow */}
            <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-l border-t border-slate-700 bg-slate-800" />
            {text}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export default Tooltip;
