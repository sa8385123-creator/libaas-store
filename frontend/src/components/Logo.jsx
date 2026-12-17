import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function Logo({ className, light = false }) {
  return (
    <Link to="/" aria-label="Libaas home" className={cn("inline-flex items-baseline gap-2", className)}>
      <span className={cn("font-display text-[28px] leading-none tracking-tight", light ? "text-white" : "text-ink")}>
        Libaas
      </span>
      <span
        lang="ur"
        dir="rtl"
        className={cn("font-urdu text-lg leading-none", light ? "text-gold" : "text-rose")}
      >
        لباس
      </span>
    </Link>
  );
}
