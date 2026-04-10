/**
 * Button – clean professional button with tactile feedback.
 * Simple variant system, no magnetic pull or shimmer effects.
 */
import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

const variants = {
  primary:
    "bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-sm hover:shadow-md",
  secondary:
    "border border-border bg-surface text-text-primary hover:bg-surface-subtle hover:border-border-muted",
  ghost:
    "text-text-secondary hover:text-text-primary hover:bg-surface-subtle",
};

function Button({
  children,
  variant = "primary",
  className,
  disabled,
  ...props
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      disabled={disabled}
      className={cn(
        "relative inline-flex items-center justify-center overflow-hidden rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export default Button;
