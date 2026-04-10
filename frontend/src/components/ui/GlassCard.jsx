/**
 * GlassCard – professional card with subtle hover interactions.
 * White background, border, and shadow with smooth state transitions.
 */
import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

function GlassCard({ children, className, hover = true, glow = false, ...props }) {
  return (
    <motion.div
      whileHover={
        hover
          ? {
              y: -3,
              transition: { type: "spring", stiffness: 400, damping: 25 },
            }
          : undefined
      }
      className={cn(
        "glass-panel relative overflow-hidden",
        hover && "cursor-default hover:border-primary-200",
        glow && "ring-1 ring-primary-100",
        className,
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export default GlassCard;
