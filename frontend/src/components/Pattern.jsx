import { cn } from "@/lib/utils";

/** Jaali lattice layer. Colour it with a text colour class, e.g. text-white/20. */
export function Pattern({ className }) {
  return <div aria-hidden="true" className={cn("pattern-jaali absolute inset-0 pointer-events-none", className)} />;
}
