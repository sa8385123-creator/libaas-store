import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Pattern } from "@/components/Pattern";
import { OCCASIONS } from "@/lib/homeContent";
import { cn } from "@/lib/utils";

export function ShopByOccasion() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8 lg:pt-28">
      <h2 className="text-3xl text-ink sm:text-4xl">Shop by occasion</h2>
      <p className="mt-2 text-muted">Start with what you are dressing for.</p>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {OCCASIONS.map((o) => (
          <Link
            key={o.key}
            to={o.to}
            className={cn("group relative block aspect-[4/5] overflow-hidden rounded-t-full", o.bg)}
          >
            <Pattern className={o.pattern} />
            <div className={cn("absolute inset-x-0 bottom-0 p-4 text-center sm:p-6", o.fg)}>
              <h3 className="text-2xl sm:text-3xl">{o.label}</h3>
              <p className={cn("mt-1 min-h-[2.5em] text-xs leading-snug sm:text-sm", o.sub)}>{o.blurb}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 group-hover:underline">
                Shop {o.label.toLowerCase()}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
