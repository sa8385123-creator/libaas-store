import { useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ProductImage } from "@/components/ProductImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";

export const SHIPPING_FEE = 250;
export const FREE_SHIPPING_FROM = 5000;

function Line({ item }) {
  const { updateItem, removeItem } = useCart();
  const [busy, setBusy] = useState(false);

  const change = async (fn, successMessage) => {
    setBusy(true);
    try {
      await fn();
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const maxQty = Math.min(20, item.stock);

  return (
    <li className="flex gap-4 py-6 first:pt-0 sm:gap-6">
      <Link to={`/product/${item.product_id}`} className="block h-32 w-24 shrink-0 overflow-hidden rounded-md bg-mist sm:h-40 sm:w-32">
        <ProductImage src={item.image_url} name={item.name} department={item.department} />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/product/${item.product_id}`} className="font-sans text-[16px] font-semibold leading-snug text-ink hover:text-rose">
              {item.name}
            </Link>
            {item.size && <p className="mt-0.5 text-sm text-muted">Size: {item.size}</p>}
            <p className="mt-0.5 text-sm text-muted">{formatPrice(item.unit_price)} each</p>
          </div>
          <p className="whitespace-nowrap font-bold text-ink">{formatPrice(item.line_total)}</p>
        </div>

        {!item.in_stock && (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-rose" role="alert">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {item.stock > 0 ? `Only ${item.stock} left. Lower the quantity to continue.` : "This item is sold out. Remove it to continue."}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex h-10 items-center rounded-md border border-line" role="group" aria-label={`Quantity for ${item.name}`}>
            <button
              type="button" aria-label="Decrease quantity" disabled={busy || item.quantity <= 1}
              onClick={() => change(() => updateItem(item.id, item.quantity - 1))}
              className="flex h-full w-10 cursor-pointer items-center justify-center text-ink hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="w-8 text-center font-semibold text-ink" aria-live="polite">{item.quantity}</span>
            <button
              type="button" aria-label="Increase quantity" disabled={busy || item.quantity >= maxQty}
              onClick={() => change(() => updateItem(item.id, item.quantity + 1))}
              className="flex h-full w-10 cursor-pointer items-center justify-center text-ink hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button" disabled={busy}
            onClick={() => change(() => removeItem(item.id), `${item.name} removed`)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted hover:text-rose disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
          </button>
        </div>
      </div>
    </li>
  );
}

export function OrderSummary({ subtotal, children }) {
  const shipping = subtotal >= FREE_SHIPPING_FROM || subtotal === 0 ? 0 : SHIPPING_FEE;
  const remaining = FREE_SHIPPING_FROM - subtotal;
  return (
    <div className="rounded-md border border-line bg-mist p-6">
      <h2 className="font-sans text-lg font-bold text-ink">Order summary</h2>
      <dl className="mt-4 space-y-3 text-[15px]">
        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-semibold text-ink">{formatPrice(subtotal)}</dd></div>
        <div className="flex justify-between">
          <dt className="text-muted">Delivery</dt>
          <dd className="font-semibold text-ink">{shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-lg">
          <dt className="font-bold text-ink">Total</dt>
          <dd className="font-bold text-ink">{formatPrice(subtotal + shipping)}</dd>
        </div>
      </dl>
      {shipping > 0 && (
        <p className="mt-3 rounded-sm bg-gold-tint px-3 py-2 text-sm text-ink">
          Add {formatPrice(remaining)} more for free delivery.
        </p>
      )}
      {children}
    </div>
  );
}

export default function Cart() {
  const { cart, loading } = useCart();
  const hasProblem = cart.items.some((i) => !i.in_stock);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <h1 className="text-4xl text-ink sm:text-5xl">Your Cart</h1>

      {loading && cart.items.length === 0 ? (
        <div className="mt-8 space-y-6">
          {[0, 1].map((i) => <Skeleton key={i} className="h-40 w-full" />)}
        </div>
      ) : cart.items.length === 0 ? (
        <div className="mx-auto mt-10 max-w-md rounded-md border border-line bg-mist px-6 py-14 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-muted" aria-hidden="true" />
          <p className="mt-4 font-display text-2xl text-ink">Your cart is empty</p>
          <p className="mt-2 text-muted">Find something you love and it will wait for you here.</p>
          <Button as={Link} to="/shop" className="mt-6" variant="dark">Start shopping</Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
          <ul className="divide-y divide-line">
            {cart.items.map((item) => <Line key={item.id} item={item} />)}
          </ul>

          <div className="lg:sticky lg:top-28">
            <OrderSummary subtotal={cart.subtotal}>
              {hasProblem ? (
                <Button className="mt-5 w-full" size="lg" disabled>Proceed to checkout</Button>
              ) : (
                <Button as={Link} to="/checkout" className="mt-5 w-full" size="lg">Proceed to checkout</Button>
              )}
              {hasProblem && <p className="mt-2 text-sm text-rose">Fix the items marked above to continue.</p>}
              <Link to="/shop" className="mt-4 block text-center text-sm font-semibold text-ink hover:text-rose hover:underline">
                Continue shopping
              </Link>
            </OrderSummary>
          </div>
        </div>
      )}
    </div>
  );
}