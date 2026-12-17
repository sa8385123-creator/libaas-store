import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Clock, Package, Users, Wallet } from "lucide-react";
import { RankedBars, Sparkline, TimeChart } from "@/components/admin/charts";
import { StatusBadge } from "@/components/OrderStatus";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { departmentLabel, formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

const sum = (rows, key) => rows.reduce((s, r) => s + r[key], 0);

function Card({ title, subtitle, children, className }) {
  return (
    <section className={cn("min-w-0 rounded-lg border border-line bg-white p-5 sm:p-6", className)}>
      <h2 className="font-sans text-lg font-bold text-ink">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Percent change with an arrow and a sign, so colour is never the only clue. */
function Delta({ current, previous, days }) {
  if (!previous) return <p className="mt-3 text-sm text-muted">No earlier period to compare</p>;
  const pct = ((current - previous) / previous) * 100;
  const up = pct >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-sm">
      <span className={cn("inline-flex items-center gap-0.5 font-bold", up ? "text-teal" : "text-rose-dark")}>
        <Icon className="h-4 w-4" aria-hidden="true" />
        {up ? "+" : "−"}{Math.abs(pct).toFixed(1)}%
      </span>
      <span className="text-muted">vs previous {days} days</span>
    </p>
  );
}

function Stat({ label, value, spark, children }) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted">{label}</p>
          <p className="mt-1.5 truncate text-[28px] font-bold leading-tight text-ink">{value}</p>
        </div>
        {spark}
      </div>
      {children}
    </div>
  );
}

function Mini({ Icon, label, value, tone = "text-ink", href }) {
  const body = (
    <div className="flex items-center gap-3 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-mist"><Icon className="h-5 w-5 text-ink" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1 text-[15px] text-muted">{label}</span>
      <span className={cn("text-lg font-bold", tone)}>{value}</span>
    </div>
  );
  return href ? <Link to={href} className="block rounded-md hover:bg-mist/60">{body}</Link> : body;
}

function useDashboard(days) {
  const [state, setState] = useState({ data: null, error: "" });
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api.get("/admin/stats"),
      api.get(`/admin/reports/sales?days=${days}`),
      api.get(`/admin/reports/sales?days=${days * 2}`),   // used only to work out the previous period
    ])
      .then(([stats, report, wide]) => {
        if (cancelled) return;
        setState({ data: { stats, report, previous: wide.daily.slice(0, Math.max(0, wide.daily.length - report.daily.length)) }, error: "" });
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setState((s) => ({ ...s, error: err.message }));
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [days, attempt]);

  return { ...state, loading, retry: () => setAttempt((a) => a + 1) };
}

export default function Dashboard() {
  const [days, setDays] = useState(30);
  const { data, error, loading, retry } = useDashboard(days);

  const view = useMemo(() => {
    if (!data) return null;
    const { report, previous, stats } = data;
    const revenue = sum(report.daily, "revenue");
    const orders = sum(report.daily, "orders");
    const prevRevenue = sum(previous, "revenue");
    const prevOrders = sum(previous, "orders");
    return {
      revenue, orders, prevRevenue, prevOrders,
      aov: orders ? revenue / orders : 0,
      prevAov: prevOrders ? prevRevenue / prevOrders : 0,
      sales: report.daily.map((d) => ({ date: d.date, value: d.revenue })),
      perDay: report.daily.map((d) => ({ date: d.date, value: d.orders })),
      stats,
      report,
    };
  }, [data]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl text-ink">Dashboard</h1>
          <p className="mt-1 text-muted">How the store is doing. Cancelled orders are left out of sales.</p>
        </div>
        <div role="group" aria-label="Time range" className="inline-flex rounded-md border border-line bg-white p-1">
          {RANGES.map((r) => (
            <button
              key={r.days} type="button" aria-pressed={days === r.days} onClick={() => setDays(r.days)}
              className={cn(
                "cursor-pointer rounded px-3.5 py-1.5 text-sm font-semibold transition-colors",
                days === r.days ? "bg-ink text-white" : "text-ink hover:bg-mist"
              )}
            >
              Last {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && !view ? (
        <div className="mt-8 rounded-lg border border-line bg-white px-6 py-14 text-center" role="alert">
          <p className="font-semibold text-ink">We could not load the dashboard</p>
          <p className="mt-1 text-muted">{error}</p>
          <Button className="mt-5" variant="dark" onClick={retry}>Try again</Button>
        </div>
      ) : !view ? (
        <div className="mt-8 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}</div>
          <Skeleton className="h-80" />
        </div>
      ) : (
        <div className={cn("mt-8 space-y-6 transition-opacity", loading && "opacity-60")} aria-busy={loading}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={`Sales, last ${days} days`} value={formatPrice(view.revenue)} spark={<Sparkline values={view.sales.map((d) => d.value)} className="mt-6" />}>
              <Delta current={view.revenue} previous={view.prevRevenue} days={days} />
            </Stat>
            <Stat label="Orders" value={view.orders.toLocaleString("en-US")} spark={<Sparkline values={view.perDay.map((d) => d.value)} color="var(--color-ink)" className="mt-6" />}>
              <Delta current={view.orders} previous={view.prevOrders} days={days} />
            </Stat>
            <Stat label="Average order" value={formatPrice(view.aov)}>
              <Delta current={view.aov} previous={view.prevAov} days={days} />
            </Stat>
            <Stat label="Waiting for you" value={view.stats.pending_orders}>
              <p className="mt-3 text-sm text-muted">
                {view.stats.pending_orders === 1 ? "pending order needs" : "pending orders need"} a decision.{" "}
                <Link to="/admin/orders" className="font-semibold text-rose hover:underline">Open orders</Link>
              </p>
            </Stat>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="Sales" subtitle={`Rupees per day, last ${days} days`} className="lg:col-span-2">
              <TimeChart data={view.sales} kind="area" name="Sales" format={formatPrice} />
            </Card>
            <Card title="Sales by Category" subtitle={`Last ${days} days`}>
              <RankedBars
                items={[...view.report.by_department]
                  .sort((a, b) => b.revenue - a.revenue)
                  .map((d) => ({ label: departmentLabel(d.department), value: d.revenue, note: `${d.units_sold} ${d.units_sold === 1 ? "item" : "items"} sold` }))}
                format={formatPrice}
                empty="No sales in this period"
              />
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="Orders" subtitle={`Orders placed per day, last ${days} days`} className="lg:col-span-2">
              <TimeChart data={view.perDay} kind="bar" color="var(--color-ink)" name="Orders" format={(v) => `${v} ${v === 1 ? "order" : "orders"}`} />
            </Card>
            <Card title="Best sellers" subtitle={`By sales, last ${days} days`}>
              <RankedBars
                items={[...view.report.top_products].sort((a, b) => b.revenue - a.revenue).slice(0, 5).map((p) => ({ label: p.name, value: p.revenue, note: `${p.units_sold} sold` }))}
                format={formatPrice}
                empty="No sales in this period"
              />
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="Recent orders" className="lg:col-span-2">
              {view.stats.recent_orders.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">No orders yet</p>
              ) : (
                <div className="-mx-2 overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-[15px]">
                    <thead>
                      <tr className="text-sm text-muted">
                        <th className="px-2 pb-2 font-semibold">Order</th>
                        <th className="px-2 pb-2 font-semibold">Customer</th>
                        <th className="px-2 pb-2 font-semibold">Status</th>
                        <th className="px-2 pb-2 text-right font-semibold">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {view.stats.recent_orders.map((o) => (
                        <tr key={o.id} className="border-t border-line">
                          <td className="px-2 py-3">
                            <span className="font-semibold text-ink">#{o.id}</span>
                            <span className="block text-xs text-muted">{formatDate(o.created_at)}</span>
                          </td>
                          <td className="px-2 py-3 text-ink">{o.customer_name}</td>
                          <td className="px-2 py-3"><StatusBadge status={o.status} /></td>
                          <td className="px-2 py-3 text-right font-semibold text-ink">{formatPrice(o.total_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card title="Store at a glance">
              <div className="divide-y divide-line">
                <Mini Icon={Wallet} label="Money received" value={formatPrice(view.stats.total_revenue)} />
                <Mini Icon={Clock} label="All orders" value={view.stats.total_orders} href="/admin/orders" />
                <Mini Icon={Users} label="Customers" value={view.stats.total_customers} href="/admin/customers" />
                <Mini Icon={Package} label="Products" value={view.stats.total_products} href="/admin/products" />
                <Mini
                  Icon={AlertTriangle} label="Low on stock" value={view.stats.low_stock_count}
                  tone={view.stats.low_stock_count > 0 ? "text-rose-dark" : "text-ink"} href="/admin/products"
                />
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}