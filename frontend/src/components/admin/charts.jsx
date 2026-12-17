import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* Small hand built charts (no chart library to install). One colour per chart, thin marks,
   a hover readout, arrow key support and a table view for screen readers. */

const shortDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const longDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export function compact(n) {
  const v = Math.abs(n);
  if (v >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${+(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n));
}

/** Rounds a maximum up to a tidy number so the axis reads 0, 5k, 10k and so on. */
function niceMax(value) {
  if (value <= 0) return 4;
  const exp = Math.pow(10, Math.floor(Math.log10(value / 4)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * exp).find((s) => s * 4 >= value) ?? 10 * exp;
  return step * 4;
}

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.floor(entry.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

const M = { l: 44, r: 14, t: 14, b: 28 };

/**
 * Sales over time. kind "area" draws a line with a soft fill, kind "bar" draws columns.
 * data: [{ date: "2026-12-01", value: 1234 }]
 */
export function TimeChart({ data, kind = "area", color = "var(--color-rose)", format, name, height = 260 }) {
  const [wrap, width] = useWidth();
  const [active, setActive] = useState(null);
  const n = data.length;
  const innerW = width - M.l - M.r;
  const innerH = height - M.t - M.b;
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const y = (v) => M.t + innerH * (1 - v / max);
  const step = kind === "bar" ? innerW / Math.max(n, 1) : innerW / Math.max(n - 1, 1);
  const x = (i) => (kind === "bar" ? M.l + (i + 0.5) * step : n === 1 ? M.l + innerW / 2 : M.l + i * step);

  const labelCount = Math.max(2, Math.min(n, Math.floor(innerW / 84)));
  const labelIdx = [...new Set(Array.from({ length: labelCount }, (_, k) => Math.round((k * (n - 1)) / (labelCount - 1 || 1))))];
  const ticks = [0, 1, 2, 3, 4].map((t) => (max / 4) * t);

  const move = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const idx = kind === "bar" ? Math.floor((px - M.l) / step) : Math.round((px - M.l) / step);
    setActive(Math.max(0, Math.min(n - 1, idx)));
  };
  const key = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); setActive((a) => Math.min(n - 1, (a ?? -1) + 1)); }
    if (e.key === "ArrowLeft") { e.preventDefault(); setActive((a) => Math.max(0, (a ?? n) - 1)); }
    if (e.key === "Escape") setActive(null);
  };

  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`).join(" ");
  const area = n ? `${line} L${x(n - 1).toFixed(1)} ${y(0)} L${x(0).toFixed(1)} ${y(0)} Z` : "";
  const barW = Math.max(1, Math.min(28, step - (step > 6 ? 2 : 1)));
  const total = data.reduce((s, d) => s + d.value, 0);
  const summary = `${name}, ${n} days, total ${format(total)}. Use the left and right arrow keys to read each day.`;

  return (
    <div ref={wrap} className="relative">
      <svg
        width={width} height={height} role="img" aria-label={summary} tabIndex={0}
        onPointerMove={move} onPointerLeave={() => setActive(null)} onKeyDown={key} onBlur={() => setActive(null)}
        className="block touch-pan-y rounded-sm"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.l} x2={width - M.r} y1={y(t)} y2={y(t)} stroke="var(--color-line)" strokeWidth="1" strokeDasharray={t === 0 ? undefined : "3 4"} />
            <text x={M.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="12" fill="var(--color-muted)">{compact(t)}</text>
          </g>
        ))}
        {labelIdx.map((i) => (
          <text key={i} x={x(i)} y={height - 8} textAnchor={i === n - 1 && n > 1 ? "end" : "middle"} fontSize="12" fill="var(--color-muted)">{shortDate(data[i].date)}</text>
        ))}

        {kind === "area" ? (
          <>
            <path d={area} fill={color} opacity="0.12" />
            <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          </>
        ) : (
          data.map((d, i) => {
            const h = Math.max(0, y(0) - y(d.value));
            const bx = x(i) - barW / 2;
            const r = Math.min(4, barW / 2, h);
            return h > 0 ? (
              <path
                key={d.date}
                d={`M${bx} ${y(0)} V${y(d.value) + r} Q${bx} ${y(d.value)} ${bx + r} ${y(d.value)} H${bx + barW - r} Q${bx + barW} ${y(d.value)} ${bx + barW} ${y(d.value) + r} V${y(0)} Z`}
                fill={color} opacity={active === null || active === i ? 1 : 0.45}
              />
            ) : null;
          })
        )}

        {active !== null && (
          <g pointerEvents="none">
            {kind === "area" && <line x1={x(active)} x2={x(active)} y1={M.t} y2={y(0)} stroke="var(--color-ink)" strokeOpacity="0.25" />}
            {kind === "area" && <circle cx={x(active)} cy={y(data[active].value)} r="5" fill={color} stroke="#fff" strokeWidth="2" />}
          </g>
        )}
      </svg>

      {active !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-white px-3 py-2 shadow-lg"
          style={{ left: Math.max(64, Math.min(width - 64, x(active))) }}
          role="status"
        >
          <p className="text-xs text-muted">{longDate(data[active].date)}</p>
          <p className="mt-0.5 flex items-center gap-2 text-sm">
            <span aria-hidden="true" className="h-0.5 w-3 rounded" style={{ background: color }} />
            <span className="font-bold text-ink">{format(data[active].value)}</span>
            <span className="text-muted">{name}</span>
          </p>
        </div>
      )}

      <details className="mt-2 text-sm">
        <summary className="inline-block cursor-pointer text-muted hover:text-ink">View as table</summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-md border border-line">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-mist"><tr><th className="px-3 py-2 font-semibold">Date</th><th className="px-3 py-2 text-right font-semibold">{name}</th></tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.date} className="border-t border-line"><td className="px-3 py-1.5">{longDate(d.date)}</td><td className="px-3 py-1.5 text-right">{format(d.value)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/**
 * Ranked horizontal bars with the name and value written on each row, so nothing needs hovering.
 * items: [{ label, value, note }]
 */
export function RankedBars({ items, color = "var(--color-teal)", format, empty = "Nothing to show yet" }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <p className="py-8 text-center text-sm text-muted">{empty}</p>;
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-[15px] font-medium text-ink">{item.label}</span>
            <span className="whitespace-nowrap text-[15px] font-bold text-ink">{format(item.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-mist" role="presentation">
            <div className="h-2 rounded-full" style={{ width: `${Math.max(2, (item.value / max) * 100)}%`, background: color }} />
          </div>
          {item.note && <p className="mt-1 text-xs text-muted">{item.note}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Tiny trend line for the stat cards. Decorative: the number beside it says everything. */
export function Sparkline({ values, color = "var(--color-rose)", className }) {
  const w = 96, h = 32;
  const max = Math.max(1, ...values), min = Math.min(0, ...values);
  const pts = values.map((v, i) => `${((i / Math.max(values.length - 1, 1)) * (w - 4) + 2).toFixed(1)},${(h - 3 - ((v - min) / (max - min || 1)) * (h - 6)).toFixed(1)}`);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className={cn("shrink-0", className)}>
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}