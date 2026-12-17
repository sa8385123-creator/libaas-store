import { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

/** Text field with a label, hint and error message. `endAdornment` sits inside the right edge. */
export const Input = forwardRef(function Input(
  { label, error, hint, className, id, endAdornment, ...props }, ref
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          ref={ref}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={cn(
            "h-11 w-full rounded-md border bg-white px-3.5 text-[15px] text-ink placeholder:text-muted/70 transition-colors",
            "border-line hover:border-ink/40 focus:border-ink focus:outline-none focus:ring-2 focus:ring-rose/30",
            error && "border-rose focus:border-rose",
            endAdornment && "pr-11",
            className
          )}
          {...props}
        />
        {endAdornment && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-1.5">{endAdornment}</div>
        )}
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="text-sm text-rose">{error}</p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
});
