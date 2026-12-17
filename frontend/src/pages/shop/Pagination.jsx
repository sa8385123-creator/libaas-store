import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** 1 ... 4 5 6 ... 12 style list of page numbers. */
function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap-" + p);
    out.push(p);
  });
  return out;
}

export function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null;
  const base =
    "inline-flex h-10 min-w-10 items-center justify-center rounded-md px-3 text-[15px] font-semibold transition-colors cursor-pointer";
  return (
    <nav aria-label="Pages" className="mt-12 flex flex-wrap items-center justify-center gap-1.5">
      <button
        type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}
        className={cn(base, "text-ink hover:bg-mist disabled:pointer-events-none disabled:opacity-40")}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span className="ml-1 hidden sm:inline">Previous</span>
      </button>

      {pageList(page, pages).map((p) =>
        typeof p === "string" ? (
          <span key={p} className="px-1 text-muted" aria-hidden="true">…</span>
        ) : (
          <button
            key={p} type="button" onClick={() => onPage(p)}
            aria-label={`Page ${p}`} aria-current={p === page ? "page" : undefined}
            className={cn(base, p === page ? "bg-ink text-white" : "text-ink hover:bg-mist")}
          >
            {p}
          </button>
        )
      )}

      <button
        type="button" disabled={page >= pages} onClick={() => onPage(page + 1)}
        className={cn(base, "text-ink hover:bg-mist disabled:pointer-events-none disabled:opacity-40")}
        aria-label="Next page"
      >
        <span className="mr-1 hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}