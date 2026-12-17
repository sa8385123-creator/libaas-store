import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ProductImage } from "@/components/ProductImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";

const METHOD_NAMES = { cod: "Cash on delivery", card: "Card", jazzcash: "JazzCash" };

export default function OrderPlaced() {
  const { id } = useParams();
  const [state, setState] = useState({ order: null, loading: true, error: "" });

  useEffect(() => {
    let cancelled = false;
    api.get(`/orders/${id}`)
      .then((order) => !cancelled && setState({ order, loading: false, error: "" }))
      .catch((err) => !cancelled && setState({ order: null, loading: false, error: err.message }));
    return () => { cancelled = true; };
  }, [id]);

  const { order, loading, error } = state;

  if (loading) {
    return <div className="mx-auto max-w-2xl space-y-4 px-4 py-14"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-48 w-full" /></div>;
  }
  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-4xl text-ink">We could not find that order</h1>
        <p className="mt-3 text-muted">{error}</p>
        <Button as={Link} to="/shop" className="mt-6" variant="dark">Keep shopping</Button>
      </div>
    );
  }

  const paid = order.payment?.status === "paid";
  const method = METHOD_NAMES[order.payment?.method] || "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <div className="text-center">
        <CircleCheck className="mx-auto h-14 w-14 text-teal" aria-hidden="true" />
        <h1 className="mt-4 text-4xl text-ink sm:text-5xl">Thank you, your order is placed</h1>
        <p className="mt-3 text-lg text-muted">
          Order <span className="font-semibold text-ink">#{order.id}</span> on {formatDate(order.created_at)}.
          {paid ? " Your payment went through." : " Please keep the amount ready when it arrives."}
        </p>
      </div>

      <div className="mt-10 rounded-md border border-line">
        <ul className="divide-y divide-line">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex gap-4 p-4">
              <div className="h-20 w-16 shrink-0 overflow-hidden rounded-sm bg-mist">
                <ProductImage src={i.image_url} name={i.product_name} department="men" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{i.product_name}</p>
                <p className="text-sm text-muted">{i.size ? `Size ${i.size} · ` : ""}Qty {i.quantity}</p>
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
        <div>
          <h2 className="font-sans text-sm font-bold text-ink">Delivering to</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
            {order.shipping_name}<br />{order.shipping_address}<br />{order.shipping_city}<br />{order.shipping_phone}
          </p>
        </div>
        <div>
          <h2 className="font-sans text-sm font-bold text-ink">Payment</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
            {method}<br />{paid ? "Paid" : "To pay on delivery"}
            {order.payment?.transaction_ref && (<><br />Ref: {order.payment.transaction_ref}</>)}
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Button as={Link} to="/orders" variant="dark">View my orders</Button>
        <Button as={Link} to="/shop" variant="outline">Keep shopping</Button>
      </div>
    </div>
  );
}