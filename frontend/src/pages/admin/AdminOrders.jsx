import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/pages/shop/Pagination";
import { ProductImage } from "@/components/ProductImage";
import { StatusBadge, StatusTrack, statusLabel } from "@/components/OrderStatus";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const TABS = ["all", "pending", "confirmed", "shipped", "delivered", "cancelled"];
const METHODS = { cod: "Cash on delivery", card: "Card", jazzcash: "JazzCash" };

/** What an order can do next, and what to call the button. */
const NEXT = {
  pending: { to: "confirmed", label: "Confirm order", short: "Confirm" },
  confirmed: { to: "shipped", label: "Mark as shipped", short: "Ship" },
  shipped: { to: "delivered", label: "Mark as delivered", short: "Delivered" },
};

function PaymentPill({ payment }) {
  if (!payment) return <span className="text-sm text-muted">None</span>;
  const map = {
    paid: ["Paid", "bg-teal-tint text-teal-deep"],
    pending: ["Pay on delivery", "bg-gold-tint text-ink"],
    failed: ["Not paid", "bg-mist text-muted"],
    refunded: ["Refunded", "bg-rose-tint text-rose-dark"],
  };
  const [label, cls] = map[payment.status] || [payment.status, "bg-mist text-ink"];
  return (
    <div>
      <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-semibold", cls)}>{label}</span>
      <span className="mt-0.5 block text-xs text-muted">{METHODS[payment.method] || payment.method}</span>
    </div>
  );
}

function OrderDrawer({ order, onClose, onChange }) {
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const closeRef = useRef(null);
  const next = NEXT[order.status];
  const canCancel = order.status === "pending" || order.status === "confirmed";

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  useEffect(() => setConfirmCancel(false), [order.id, order.status]);

  const move = async (status) => {
    setBusy(true);
    try {
      const updated = await api.put(`/admin/orders/${order.id}/status`, { status });
      onChange(updated);
      toast.success(`Order #${order.id} is now ${statusLabel(status).toLowerCase()}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const p = order.payment;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="od-title">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden="true" />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-4">
          <div>
            <h2 id="od-title" className="font-sans text-xl font-bold text-ink">Order #{order.id}</h2>
            <p className="mt-0.5 text-sm text-muted">Placed on {formatDate(order.created_at)}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md hover:bg-mist">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {order.status === "cancelled" ? (
            <p className="rounded-md bg-rose-tint px-4 py-3 text-[15px] text-rose-dark">
              This order was cancelled. {p?.status === "refunded" ? "The payment was refunded." : ""} The items went back into stock.
            </p>
          ) : (
            <div className="rounded-md border border-line p-4"><StatusTrack status={order.status} /></div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-md border border-line p-4">
              <h3 className="font-sans text-sm font-bold text-ink">Customer</h3>
              <p className="mt-2 text-[15px] text-ink">{order.customer_name}</p>
              <p className="break-all text-sm text-muted">{order.customer_email}</p>
            </div>
            <div className="rounded-md border border-line p-4">
              <h3 className="font-sans text-sm font-bold text-ink">Deliver to</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink">
                {order.shipping_name}<br />{order.shipping_address}<br />{order.shipping_city}
              </p>
              <a href={`tel:${order.shipping_phone}`} className="mt-1 inline-block text-sm font-semibold text-rose hover:underline">{order.shipping_phone}</a>
            </div>
          </div>

          <div className="rounded-md border border-line">
            <ul className="divide-y divide-line">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex gap-3 p-3">
                  <div className="h-16 w-12 shrink-0 overflow-hidden rounded-sm bg-mist">
                    <ProductImage src={i.image_url} name={i.product_name} department="men" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link to={`/product/${i.product_id}`} className="block truncate font-semibold text-ink hover:text-rose">{i.product_name}</Link>
                    <p className="text-sm text-muted">{i.size ? `Size ${i.size} · ` : ""}Qty {i.quantity} · {formatPrice(i.unit_price)} each</p>
                  </div>
                  <p className="whitespace-nowrap font-semibold text-ink">{formatPrice(i.line_total)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line bg-mist p-4 text-[15px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatPrice(order.items_subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.shipping_fee > 0 ? formatPrice(order.shipping_fee) : "Free"}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-lg font-bold text-ink"><dt>Total</dt><dd>{formatPrice(order.total_amount)}</dd></div>
            </dl>
          </div>

          <div className="rounded-md border border-line p-4">
            <h3 className="font-sans text-sm font-bold text-ink">Payment</h3>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <PaymentPill payment={p} />
              {p?.transaction_ref && <span className="text-sm text-muted">Ref: {p.transaction_ref}</span>}
            </div>
            {p?.method === "cod" && p.status === "pending" && order.status !== "cancelled" && (
              <p className="mt-3 text-sm text-muted">The cash is recorded as received when you mark this order as delivered.</p>
            )}
          </div>
        </div>

        {(next || canCancel) && (
          <div className="border-t border-line px-6 py-4">
            {confirmCancel ? (
              <div role="alertdialog" aria-label="Confirm cancellation">
                <p className="font-semibold text-ink">Cancel order #{order.id}?</p>
                <p className="mt-1 text-sm text-muted">The items return to stock{p?.status === "paid" ? " and the payment is marked refunded" : ""}. This cannot be undone.</p>
                <div className="mt-3 flex gap-3">
                  <Button onClick={() => move("cancelled")} loading={busy}>Yes, cancel order</Button>
                  <Button variant="outline" onClick={() => setConfirmCancel(false)} disabled={busy}>Keep order</Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                {canCancel ? <Button variant="danger" onClick={() => setConfirmCancel(true)} disabled={busy}>Cancel order</Button> : <span />}
                {next && <Button onClick={() => move(next.to)} loading={busy}>{next.label}</Button>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    try {
      setOrders(await api.get("/admin/orders"));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c = { all: orders?.length ?? 0 };
    TABS.slice(1).forEach((t) => { c[t] = orders?.filter((o) => o.status === t).length ?? 0; });
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    if (!orders) return [];
    const needle = q.trim().toLowerCase().replace(/^#/, "");
    return orders.filter((o) => {
      if (tab !== "all" && o.status !== tab) return false;
      if (!needle) return true;
      return (
        String(o.id) === needle || o.customer_name.toLowerCase().includes(needle) ||
        o.customer_email.toLowerCase().includes(needle) || o.shipping_city.toLowerCase().includes(needle)
      );
    });
  }, [orders, tab, q]);

  useEffect(() => setPage(1), [tab, q]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const shown = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const open = orders?.find((o) => o.id === openId) ?? null;

  const replace = (updated) => setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)));

  const quickMove = async (order, e) => {
    e.stopPropagation();
    const next = NEXT[order.status];
    try {
      replace(await api.put(`/admin/orders/${order.id}/status`, { status: next.to }));
      toast.success(`Order #${order.id} is now ${statusLabel(next.to).toLowerCase()}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <h1 className="text-4xl text-ink">Orders</h1>
      <p className="mt-1 text-muted">Confirm, ship and deliver orders. Open an order to see everything about it.</p>

      {error && !orders ? (
        <div className="mt-8 rounded-lg border border-line bg-white px-6 py-14 text-center" role="alert">
          <p className="font-semibold text-ink">We could not load the orders</p>
          <p className="mt-1 text-muted">{error}</p>
          <Button className="mt-5" variant="dark" onClick={load}>Try again</Button>
        </div>
      ) : !orders ? (
        <div className="mt-8 space-y-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="relative min-w-60 flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders"
                placeholder="Order number, customer or city"
                className="h-11 w-full rounded-md border border-line bg-white pl-10 pr-3 text-[15px] text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none focus:ring-2 focus:ring-rose/30"
              />
            </div>
          </div>

          <div role="group" aria-label="Order status" className="mt-4 flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}
                className={cn("cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors", tab === t ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink")}
              >
                {t === "all" ? "All orders" : statusLabel(t)}{" "}
                <span className={tab === t ? "text-white/80" : t === "pending" && counts[t] > 0 ? "font-bold text-rose-dark" : "text-muted"}>{counts[t]}</span>
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="mt-6 rounded-lg border border-line bg-white px-6 py-16 text-center">
              <p className="font-display text-2xl text-ink">No orders here</p>
              <p className="mt-2 text-muted">{orders.length === 0 ? "Orders will show up as soon as customers place them." : "Try another status or search."}</p>
            </div>
          ) : (
            <div className="relative mt-6 overflow-x-auto rounded-lg border border-line bg-white">
              <table className="w-full min-w-[820px] text-left">
                <thead className="border-b border-line bg-mist text-sm text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Order</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Payment</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Total</th>
                    <th className="px-4 py-3"><span className="sr-only">Next step</span></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((o) => {
                    const next = NEXT[o.status];
                    const count = o.items.reduce((n, i) => n + i.quantity, 0);
                    return (
                      <tr key={o.id} className="cursor-pointer border-b border-line last:border-b-0 hover:bg-mist/60" onClick={() => setOpenId(o.id)}>
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => setOpenId(o.id)} className="cursor-pointer text-left font-semibold text-ink hover:text-rose">#{o.id}</button>
                          <span className="block text-sm text-muted">{formatDate(o.created_at)} · {count} {count === 1 ? "item" : "items"}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="block text-[15px] text-ink">{o.customer_name}</span>
                          <span className="block text-sm text-muted">{o.shipping_city}</span>
                        </td>
                        <td className="px-4 py-3"><PaymentPill payment={o.payment} /></td>
                        <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                        <td className="px-4 py-3 text-right font-semibold text-ink whitespace-nowrap">{formatPrice(o.total_amount)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {next && <Button size="sm" variant="subtle" onClick={(e) => quickMove(o, e)} aria-label={`${next.label} for order ${o.id}`}>{next.short}</Button>}
                            <ChevronRight className="h-4 w-4 text-muted" aria-hidden="true" />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {filtered.length > 0 && (
            <p className="mt-3 text-sm text-muted">Showing {(cur - 1) * PAGE_SIZE + 1} to {(cur - 1) * PAGE_SIZE + shown.length} of {filtered.length} orders</p>
          )}
          <Pagination page={cur} pages={pages} onPage={setPage} />
        </>
      )}

      {open && <OrderDrawer order={open} onClose={() => setOpenId(null)} onChange={replace} />}
    </div>
  );
}