/**
 * FloatingInput – Floating label input field.
 * The label starts as placeholder text and floats up when focused or filled.
 * Integrates with react-hook-form via the register prop spread.
 * Supports required asterisk and inputMode.
 */
import { cn } from "../../utils/cn";
import { forwardRef } from "react";

const FloatingInput = forwardRef(function FloatingInput(
  { label, id, error, type = "text", required, inputMode, className, ...props },
  ref
) {
  return (
    <div className="relative">
      <input
        ref={ref}
        id={id}
        type={type}
        inputMode={inputMode}
        placeholder=" "
        autoComplete="off"
        aria-label={label}
        className={cn(
          "peer input pt-5 pb-2.5",
          error && "border-red-300 focus:border-red-400",
          className,
        )}
        {...props}
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute left-4 top-1.5 translate-y-0 text-[10px] font-semibold uppercase tracking-wider text-text-secondary transition-all duration-200 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm peer-placeholder-shown:font-medium peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-semibold peer-focus:uppercase peer-focus:tracking-wider peer-focus:text-primary-600"
      >
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {error && (
        <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1" role="alert">
          <span className="inline-block h-1 w-1 rounded-full bg-red-400" />
          {error}
        </p>
      )}
    </div>
  );
});

export default FloatingInput;
