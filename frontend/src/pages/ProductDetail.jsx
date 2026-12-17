import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Check, Minus, Plus, RotateCcw, Truck } from "lucide-react";
import { toast } from "sonner";
import { Reviews, Stars } from "@/pages/product/Reviews";
import { Button } from "@/components/ui/Button";
import { ProductCard, ProductCardSkeleton } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { api, qs } from "@/lib/api";
import { departmentLabel, discountPercent, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const MAX_QTY = 10;

function Related({ product }) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    let cancelled = false;
    setItems(null);
    api.get(`/products${qs({ category_id: product.category_id, page_size: 8 })}`, { auth: false })
      .then((d) => !cancelled && setItems(d.items.filter((p) => p.id !== product.id).slice(0, 4)))
      .catch(() => !cancelled && setItems([]));
    return () => { cancelled = true; };
  }, [product.id, product.category_id]);

  if (items && items.length === 0) return null;
  return (
    <section aria-labelledby="related-title">
      <h2 id="related-title" className="text-3xl text-ink">You may also like</h2>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
        {items === null
          ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}

function Loading() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8">
      <Skeleton className="aspect-[3/4] w-full" />
      <div className="space-y-4">
        <Skeleton className="h-4 w-1/3" /><Skeleton className="h-10 w-3/4" /><Skeleton className="h-6 w-1/4" />
        <Skeleton className="h-24 w-full" /><Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [state, setState] = useState({ product: null, loading: true, error: "", notFound: false });
  const [size, setSize] = useState("");
  const [sizeError, setSizeError] = useState("");
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);

  const load = useCallback(() => {
    return api.get(`/products/${id}`, { auth: false })
      .then((product) => setState({ product, loading: false, error: "", notFound: false }))
      .catch((err) =>
        setState({ product: null, loading: false, error: err.message, notFound: err.status === 404 })
      );
  }, [id]);

  useEffect(() => {
    setState({ product: null, loading: true, error: "", notFound: false });
    setSize(""); setSizeError(""); setQty(1); setAdded(false);
    load();
  }, [load]);

  const { product, loading, error, notFound } = state;

  if (loading) return <Loading />;
  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-4xl text-ink">{notFound ? "We could not find that product" : "Something went wrong"}</h1>
        <p className="mt-3 text-muted">{notFound ? "It may have been removed, or the link is wrong." : error}</p>
        <Button as={Link} to="/shop" className="mt-6" variant="dark">Keep shopping</Button>
      </div>
    );
  }

  const onSale = product.sale_price !== null;
  const off = discountPercent(product.price, product.sale_price);
  const soldOut = product.stock <= 0;
  const needsSize = product.sizes.length > 0;
  const maxQty = Math.min(MAX_QTY, product.stock);

  const add = async () => {
    if (!user) {
      toast.message("Sign in to add items to your cart");
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    if (needsSize && !size) {
      setSizeError("Choose a size first");
      return;
    }
    setBusy(true);
    try {
      await addItem({ product_id: product.id, size: needsSize ? size : "", quantity: qty });
      setAdded(true);
      toast.success(`${product.name} added to your cart`, {
        action: { label: "View Cart", onClick: () => navigate("/cart") },
      });
      setTimeout(() => setAdded(false), 2500);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link to="/" className="hover:text-ink hover:underline">Home</Link>
        <span aria-hidden="true"> / </span>
        <Link to={`/shop?department=${product.department}`} className="hover:text-ink hover:underline">
          {departmentLabel(product.department)}
        </Link>
        <span aria-hidden="true"> / </span>
        <Link to={`/shop?department=${product.department}&category_id=${product.category_id}`} className="hover:text-ink hover:underline">
          {product.category_name}
        </Link>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,480px)_1fr] lg:items-start lg:gap-14">
        <div className="relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden rounded-md bg-mist lg:sticky lg:top-28 lg:max-w-none">
          <ProductImage src={product.image_url} name={product.name} department={product.department} iconSize="h-16 w-16" />
          {onSale && !soldOut && (
            <span className="absolute left-3 top-3 rounded-sm bg-rose px-2.5 py-1 text-sm font-bold text-white">{off}% off</span>
          )}
        </div>

        <div className="lg:py-2">
          <p className="text-sm font-semibold text-rose">{product.category_name}</p>
          <h1 className="mt-1.5 text-4xl leading-tight text-ink sm:text-5xl">{product.name}</h1>

          {product.review_count > 0 && (
            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
              <Stars value={product.avg_rating} />
              <span>{product.avg_rating.toFixed(1)} ({product.review_count} {product.review_count === 1 ? "review" : "reviews"})</span>
            </a>
          )}

          <p className="mt-5 flex flex-wrap items-baseline gap-x-3">
            <span className="text-3xl font-bold text-ink">{formatPrice(product.final_price)}</span>
            {onSale && <span className="text-lg text-muted line-through">{formatPrice(product.price)}</span>}
          </p>

          {product.description && (
            <p className="mt-5 max-w-prose text-[17px] leading-relaxed text-ink/85">{product.description}</p>
          )}
          {product.material && (
            <p className="mt-3 text-[15px] text-muted"><span className="font-semibold text-ink">Material:</span> {product.material}</p>
          )}

          {needsSize && (
            <div className="mt-7" role="radiogroup" aria-label="Size">
              <p className="text-sm font-bold text-ink">Size</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s} type="button" role="radio" aria-checked={size === s}
                    onClick={() => { setSize(s); setSizeError(""); }}
                    className={cn(
                      "h-11 min-w-12 cursor-pointer rounded-md border px-3.5 text-[15px] font-semibold transition-colors",
                      size === s ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {sizeError && <p className="mt-2 text-sm text-rose" role="alert">{sizeError}</p>}
            </div>
          )}

          <p className={cn("mt-6 text-sm font-semibold", soldOut ? "text-rose" : product.stock <= 5 ? "text-ink" : "text-teal")}>
            {soldOut ? "Sold out" : product.stock <= 5 ? `Only ${product.stock} left` : "In stock"}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {!soldOut && (
              <div className="flex h-12 items-center rounded-md border border-line" role="group" aria-label="Quantity">
                <button
                  type="button" aria-label="Decrease quantity" disabled={qty <= 1}
                  onClick={() => setQty((q) => q - 1)}
                  className="flex h-full w-11 cursor-pointer items-center justify-center text-ink hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="w-9 text-center font-semibold text-ink" aria-live="polite">{qty}</span>
                <button
                  type="button" aria-label="Increase quantity" disabled={qty >= maxQty}
                  onClick={() => setQty((q) => q + 1)}
                  className="flex h-full w-11 cursor-pointer items-center justify-center text-ink hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
            <Button size="lg" className="min-w-52 flex-1 sm:flex-none" onClick={add} loading={busy} disabled={soldOut}>
              {added ? (<><Check className="h-5 w-5" aria-hidden="true" /> Added</>) : soldOut ? "Sold out" : "Add to cart"}
            </Button>
          </div>

          <ul className="mt-8 space-y-3 border-t border-line pt-6 text-[15px] text-ink/85">
            <li className="flex items-center gap-3">
              <Truck className="h-5 w-5 text-rose" aria-hidden="true" />
              Free delivery over Rs. 5,000. Otherwise Rs. 250.
            </li>
            <li className="flex items-center gap-3">
              <RotateCcw className="h-5 w-5 text-rose" aria-hidden="true" />
              Easy exchange within 7 days.
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-16 space-y-16 border-t border-line pt-12">
        <Reviews productId={product.id} onChanged={load} />
        <Related product={product} />
      </div>
    </div>
  );
}