import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const BADGES = {
  pending: { label: "Pending", cls: "bg-gold-tint text-ink" },
  confirmed: { label: "Confirmed", cls: "bg-teal-tint text-teal-deep" },
  shipped: { label: "Shipped", cls: "bg-ink text-white" },
  delivered: { label: "Delivered", cls: "bg-teal text-white" },
  cancelled: { label: "Cancelled", cls: "bg-rose-tint text-rose-dark" },
};

export const statusLabel = (status) => BADGES[status]?.label ?? status;

export function StatusBadge({ status, className }) {
  const b = BADGES[status] ?? { label: status, cls: "bg-mist text-ink" };
  return (
    <span className={cn("inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold", b.cls, className)}>
      {b.label}
    </span>
  );
}

const STEPS = ["pending", "confirmed", "shipped", "delivered"];

/** Four step progress line. Cancelled orders do not show it. */
export function StatusTrack({ status }) {
  if (status === "cancelled") return null;
  const current = STEPS.indexOf(status);
  return (
    <ol className="flex items-start" aria-label="Order progress">
      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className="relative flex-1 text-center" aria-current={i === current ? "step" : undefined}>
            {i > 0 && (
              <span aria-hidden="true" className={cn("absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2", i <= current ? "bg-teal" : "bg-line")} />
            )}
            <span
              className={cn(
                "relative mx-auto flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold",
                done ? "border-teal bg-teal text-white" : "border-line bg-white text-muted"
              )}
            >
              {done ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}
            </span>
            <span className={cn("mt-2 block text-xs sm:text-sm", i === current ? "font-bold text-ink" : "text-muted")}>
              {statusLabel(step)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}