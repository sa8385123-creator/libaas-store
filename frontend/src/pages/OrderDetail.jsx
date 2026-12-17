import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ProductImage } from "@/components/ProductImage";
import { StatusBadge, StatusTrack } from "@/components/OrderStatus";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";

const METHOD_NAMES = { cod: "Cash on delivery", card: "Card", jazzcash: "JazzCash" };
const PAYMENT_NAMES = { pending: "To pay on delivery", paid: "Paid", failed: "Not paid", refunded: "Refunded" };

export default function OrderDetail() {
  const { id } = useParams();
  const [state, setState] = useState({ order: null, loading: true, error: "" });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setState({ order: null, loading: true, error: "" });
    api.get(`/orders/${id}`)
      .then((order) => !cancelled && setState({ order, loading: false, error: "" }))
      .catch((err) => !cancelled && setState({ order: null, loading: false, error: err.message }));
    return () => { cancelled = true; };
  }, [id]);

  const { order, loading, error } = state;

  const cancel = async () => {
    setBusy(true);
    try {
      const updated = await api.post(`/orders/${id}/cancel`);
      setState({ order: updated, loading: false, error: "" });
      setConfirming(false);
      toast.success("Your order was cancelled");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-3xl space-y-4 px-4 py-12"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-24 w-full" /><Skeleton className="h-56 w-full" /></div>;
  }
  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-4xl text-ink">We could not find that order</h1>
        <p className="mt-3 text-muted">{error}</p>
        <Button as={Link} to="/orders" className="mt-6" variant="dark">Back to my orders</Button>
      </div>
    );
  }

  const canCancel = order.status === "pending" || order.status === "confirmed";
  const payment = order.payment;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-12">
      <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-rose">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My orders
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-4xl text-ink sm:text-5xl">Order #{order.id}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-2 text-muted">Placed on {formatDate(order.created_at)}</p>

      {order.status !== "cancelled" && (
        <div className="mt-8 rounded-md border border-line p-5 sm:px-8"><StatusTrack status={order.status} /></div>
      )}
      {order.status === "cancelled" && (
        <p className="mt-8 rounded-md bg-rose-tint px-5 py-4 text-[15px] text-rose-dark">
          This order was cancelled. {payment?.status === "refunded" ? "Your payment was refunded." : ""}
        </p>
      )}

      <div className="mt-6 rounded-md border border-line">
        <ul className="divide-y divide-line">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex gap-4 p-4">
              <Link to={`/product/${i.product_id}`} className="block h-24 w-20 shrink-0 overflow-hidden rounded-sm bg-mist">
                <ProductImage src={i.image_url} name={i.product_name} department="men" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link to={`/product/${i.product_id}`} className="font-semibold text-ink hover:text-rose">{i.product_name}</Link>
                <p className="mt-0.5 text-sm text-muted">{i.size ? `Size ${i.size} · ` : ""}Qty {i.quantity} · {formatPrice(i.unit_price)} each</p>
              </div>
              <p className="whitespace-nowrap font-semibold text-ink">{formatPrice(i.line_total)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-line bg-mist p-4 text-[15px]">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="text-ink">{formatPrice(order.items_subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="text-ink">{order.shipping_fee > 0 ? formatPrice(order.shipping_fee) : "Free"}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt className="text-ink">Total</dt><dd className="text-ink">{formatPrice(order.total_amount)}</dd></div>
        </dl>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="rounded-md border border-line p-5">
          <h2 className="font-sans text-sm font-bold text-ink">Delivering to</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            {order.shipping_name}<br />{order.shipping_address}<br />{order.shipping_city}<br />{order.shipping_phone}
          </p>
        </div>
        <div className="rounded-md border border-line p-5">
          <h2 className="font-sans text-sm font-bold text-ink">Payment</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            {METHOD_NAMES[payment?.method] || "Not recorded"}<br />
            {payment ? PAYMENT_NAMES[payment.status] || payment.status : ""}
            {payment?.transaction_ref && (<><br />Ref: {payment.transaction_ref}</>)}
            {payment?.paid_at && (<><br />Paid on {formatDate(payment.paid_at)}</>)}
          </p>
        </div>
      </div>

      {canCancel && (
        <div className="mt-8 border-t border-line pt-6">
          {!confirming ? (
            <Button variant="danger" onClick={() => setConfirming(true)}>Cancel this order</Button>
          ) : (
            <div className="rounded-md border border-rose/40 bg-rose-tint/50 p-5" role="alertdialog" aria-label="Confirm cancellation">
              <p className="font-semibold text-ink">Cancel order #{order.id}?</p>
              <p className="mt-1 text-[15px] text-muted">
                The items go back on the shelf{payment?.status === "paid" ? " and your payment is refunded" : ""}. You cannot undo this.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button variant="primary" onClick={cancel} loading={busy}>Yes, cancel order</Button>
                <Button variant="outline" onClick={() => setConfirming(false)} disabled={busy}>Keep my order</Button>
              </div>
            </div>
          )}
          <p className="mt-3 text-sm text-muted">You can cancel until the order has shipped.</p>
        </div>
      )}
    </div>
  );
}