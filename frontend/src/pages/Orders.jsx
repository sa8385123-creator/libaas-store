import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/OrderStatus";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";

export default function Orders() {
  const [state, setState] = useState({ orders: null, error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ orders: null, error: "" });
    api.get("/orders")
      .then((orders) => !cancelled && setState({ orders, error: "" }))
      .catch((err) => !cancelled && setState({ orders: [], error: err.message }));
    return () => { cancelled = true; };
  }, [attempt]);

  const { orders, error } = state;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-12">
      <h1 className="text-4xl text-ink sm:text-5xl">My orders</h1>

      {orders === null ? (
        <div className="mt-8 space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
      ) : error ? (
        <div className="mt-8 rounded-md border border-line bg-mist px-6 py-12 text-center" role="alert">
          <p className="font-semibold text-ink">We could not load your orders</p>
          <p className="mt-1 text-muted">{error}</p>
          <Button className="mt-5" variant="dark" onClick={() => setAttempt((a) => a + 1)}>Try again</Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="mx-auto mt-10 max-w-md rounded-md border border-line bg-mist px-6 py-14 text-center">
          <PackageOpen className="mx-auto h-10 w-10 text-muted" aria-hidden="true" />
          <p className="mt-4 font-display text-2xl text-ink">No orders yet</p>
          <p className="mt-2 text-muted">When you place an order, you can follow it here.</p>
          <Button as={Link} to="/shop" className="mt-6" variant="dark">Start shopping</Button>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((o) => {
            const count = o.items.reduce((n, i) => n + i.quantity, 0);
            const names = o.items.map((i) => i.product_name);
            return (
              <li key={o.id}>
                <Link
                  to={`/orders/${o.id}`}
                  className="group flex items-center gap-4 rounded-md border border-line p-5 transition-colors hover:border-ink"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="font-sans text-lg font-bold text-ink">Order #{o.id}</p>
                      <StatusBadge status={o.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {formatDate(o.created_at)} · {count} {count === 1 ? "item" : "items"}
                    </p>
                    <p className="mt-2 truncate text-[15px] text-ink/85">
                      {names.slice(0, 2).join(", ")}{names.length > 2 ? ` and ${names.length - 2} more` : ""}
                    </p>
                  </div>
                  <p className="whitespace-nowrap text-lg font-bold text-ink">{formatPrice(o.total_amount)}</p>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}