import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/pages/shop/Pagination";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const VIEWS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "blocked", label: "Blocked" },
  { key: "none", label: "No orders yet" },
];

const initials = (name) => name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

function Tile({ label, value, note }) {
  return (
    <div className="rounded-lg border border-line bg-white p-5">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-1.5 text-[28px] font-bold leading-tight text-ink">{value}</p>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
    </div>
  );
}

export default function Customers() {
  const [customers, setCustomers] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [view, setView] = useState("all");
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState(null);   // customer waiting for a block confirmation
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      setCustomers(await api.get("/admin/customers"));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => {
    if (!customers) return null;
    const monthAgo = Date.now() - 30 * 24 * 3600 * 1000;
    const buyers = customers.filter((c) => c.order_count > 0);
    return {
      total: customers.length,
      newMonth: customers.filter((c) => new Date(c.created_at).getTime() >= monthAgo).length,
      buyers: buyers.length,
      avgSpend: buyers.length ? buyers.reduce((s, c) => s + c.total_spent, 0) / buyers.length : 0,
      blocked: customers.filter((c) => !c.is_active).length,
    };
  }, [customers]);

  const filtered = useMemo(() => {
    if (!customers) return [];
    const needle = q.trim().toLowerCase();
    return customers.filter((c) => {
      if (needle && ![c.name, c.email, c.city || "", c.phone || ""].some((v) => v.toLowerCase().includes(needle))) return false;
      if (view === "active") return c.is_active;
      if (view === "blocked") return !c.is_active;
      if (view === "none") return c.order_count === 0;
      return true;
    });
  }, [customers, q, view]);

  useEffect(() => setPage(1), [q, view]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const shown = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  const setActive = async (c, active) => {
    setBusyId(c.id);
    try {
      const updated = await api.put(`/admin/customers/${c.id}/active?active=${active}`);
      setCustomers((list) => list.map((x) => (x.id === c.id ? updated : x)));
      toast.success(active ? `${c.name} can sign in again` : `${c.name} is blocked`);
      setConfirm(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <h1 className="text-4xl text-ink">Customers</h1>
      <p className="mt-1 text-muted">Everyone who has signed up, and what they have spent with you.</p>

      {error && !customers ? (
        <div className="mt-8 rounded-lg border border-line bg-white px-6 py-14 text-center" role="alert">
          <p className="font-semibold text-ink">We could not load the customers</p>
          <p className="mt-1 text-muted">{error}</p>
          <Button className="mt-5" variant="dark" onClick={load}>Try again</Button>
        </div>
      ) : !customers ? (
        <div className="mt-8 space-y-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Tile label="Customers" value={stats.total} note={`${stats.newMonth} joined in the last 30 days`} />
            <Tile label="Have ordered" value={stats.buyers} note={stats.total ? `${Math.round((stats.buyers / stats.total) * 100)}% of customers` : ""} />
            <Tile label="Average spend" value={formatPrice(stats.avgSpend)} note="Per customer who has ordered" />
            <Tile label="Blocked" value={stats.blocked} note={stats.blocked ? "Cannot sign in" : "Everyone can sign in"} />
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="relative min-w-60 flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers"
                placeholder="Name, email, phone or city"
                className="h-11 w-full rounded-md border border-line bg-white pl-10 pr-3 text-[15px] text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none focus:ring-2 focus:ring-rose/30"
              />
            </div>
            <div role="group" aria-label="Show" className="inline-flex flex-wrap rounded-md border border-line bg-white p-1">
              {VIEWS.map((v) => (
                <button key={v.key} type="button" aria-pressed={view === v.key} onClick={() => setView(v.key)}
                  className={cn("cursor-pointer rounded px-3 py-1.5 text-sm font-semibold transition-colors", view === v.key ? "bg-ink text-white" : "text-ink hover:bg-mist")}>
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-6 rounded-lg border border-line bg-white px-6 py-16 text-center">
              <p className="font-display text-2xl text-ink">No customers match</p>
              <p className="mt-2 text-muted">Try another word or filter.</p>
            </div>
          ) : (
            <div className="relative mt-6 overflow-x-auto rounded-lg border border-line bg-white">
              <table className="w-full min-w-[780px] text-left">
                <thead className="border-b border-line bg-mist text-sm text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Joined</th>
                    <th className="px-4 py-3 text-right font-semibold">Orders</th>
                    <th className="px-4 py-3 text-right font-semibold">Spent</th>
                    <th className="px-4 py-3 text-right font-semibold">Account</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((c) => (
                    <tr key={c.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span aria-hidden="true" className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold", c.is_active ? "bg-rose-tint text-rose-dark" : "bg-mist text-muted")}>
                            {initials(c.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{c.name}</p>
                            <p className="truncate text-sm text-muted">{c.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[15px] text-ink">
                        {c.phone || <span className="text-muted">No phone</span>}
                        <span className="block text-sm text-muted">{c.city || "No city"}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[15px] text-ink">{formatDate(c.created_at)}</td>
                      <td className="px-4 py-3 text-right text-[15px] text-ink">{c.order_count}</td>
                      <td className="px-4 py-3 text-right font-semibold text-ink whitespace-nowrap">{c.total_spent > 0 ? formatPrice(c.total_spent) : <span className="font-normal text-muted">None</span>}</td>
                      <td className="px-4 py-3 text-right">
                        {confirm === c.id ? (
                          <div className="flex justify-end gap-2">
                            <Button size="sm" onClick={() => setActive(c, false)} loading={busyId === c.id}>Block</Button>
                            <Button size="sm" variant="outline" onClick={() => setConfirm(null)} disabled={busyId === c.id}>Keep</Button>
                          </div>
                        ) : c.is_active ? (
                          <Button size="sm" variant="subtle" onClick={() => setConfirm(c.id)} aria-label={`Block ${c.name}`}>Block</Button>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            <span className="rounded-full bg-rose-tint px-2.5 py-0.5 text-sm font-semibold text-rose-dark">Blocked</span>
                            <Button size="sm" variant="subtle" onClick={() => setActive(c, true)} loading={busyId === c.id} aria-label={`Unblock ${c.name}`}>Unblock</Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filtered.length > 0 && <p className="mt-3 text-sm text-muted">Showing {(cur - 1) * PAGE_SIZE + 1} to {(cur - 1) * PAGE_SIZE + shown.length} of {filtered.length} customers</p>}
          <Pagination page={cur} pages={pages} onPage={setPage} />
        </>
      )}
    </div>
  );
}