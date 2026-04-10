/**
 * ProgressBar – animated step progress indicator.
 * Shows step count, percentage, and a segmented bar with Framer Motion fill animation.
 */
import { motion } from "framer-motion";

const stepLabels = ["Personal", "Address", "Family", "Identity", "Review"];

function ProgressBar({ step, total }) {
  const progress = Math.min(100, Math.round((step / total) * 100));

  return (
    <div className="w-full" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
      {/* Label row */}
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="font-semibold text-text-primary">
          Step {step} <span className="text-text-secondary">of {total}</span>
        </span>
        <span className="font-medium text-primary-600">{progress}%</span>
      </div>

      {/* Segmented bar */}
      <div className="flex gap-1.5">
        {Array.from({ length: total }).map((_, index) => (
          <div
            key={index}
            className="relative h-2 flex-1 overflow-hidden rounded-full bg-slate-100"
          >
            {index < step && (
              <motion.div
                className="absolute inset-0 rounded-full bg-gradient-to-r from-primary-500 to-primary-600"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.08,
                  ease: [0.25, 0.46, 0.45, 0.94],
                }}
                style={{ transformOrigin: "left" }}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step labels beneath */}
      <div className="mt-2 flex justify-between">
        {stepLabels.slice(0, total).map((label, i) => (
          <span
            key={label}
            className={`text-[10px] font-medium transition-colors ${
              i < step ? "text-primary-600" : "text-text-muted"
            }`}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default ProgressBar;
