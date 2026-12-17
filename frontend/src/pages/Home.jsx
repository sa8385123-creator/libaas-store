import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Pattern } from "@/components/Pattern";
import { ProductCard, ProductCardSkeleton } from "@/components/ProductCard";
import { Benefits } from "@/pages/home/Benefits";
import { Newsletter } from "@/pages/home/Newsletter";
import { ShopByOccasion } from "@/pages/home/ShopByOccasion";
import { Testimonials } from "@/pages/home/Testimonials";
import { api, qs } from "@/lib/api";
import { discountPercent } from "@/lib/format";
import { HERO_IMAGES } from "@/lib/homeContent";
import { cn } from "@/lib/utils";

const SALE_ITEMS_SHOWN = 8;
const DEPARTMENT_KEYS = ["men", "women", "children", "jewellery"];

const DEPARTMENT_TILES = [
  { key: "men", label: "Men", bg: "bg-ink", fg: "text-white", pattern: "text-white/12", sub: "text-white/80" },
  { key: "women", label: "Women", bg: "bg-rose", fg: "text-white", pattern: "text-white/15", sub: "text-white" },
  { key: "children", label: "Children", bg: "bg-gold", fg: "text-ink", pattern: "text-ink/12", sub: "text-ink/85" },
  { key: "jewellery", label: "Jewellery", bg: "bg-teal-deep", fg: "text-white", pattern: "text-gold/25", sub: "text-white/80" },
];

function Arch({ className, image, children }) {
  return (
    <div className={cn("absolute overflow-hidden rounded-t-full", className)}>
      {image ? <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
      {children}
    </div>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-6 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pb-10 lg:pt-14">
      <div className="lg:col-span-6">
        <h1 className="text-[44px] leading-[1.04] text-ink sm:text-6xl lg:text-[68px]">
          For Eid, for shaadi, for every Occasion.
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
          Everyday and festive clothing for men, women and children, with jewellery to finish the look.
          Pay when it arrives.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button as={Link} to="/shop" size="lg">
            Shop new arrivals
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button as={Link} to="/shop?department=jewellery" size="lg" variant="outline">
            Browse jewellery
          </Button>
        </div>
      </div>

      <div className="relative mx-auto h-[360px] w-full max-w-[520px] sm:h-[480px] lg:col-span-6 lg:h-[520px] lg:max-w-none" aria-hidden="true">
        <Arch className="bottom-0 left-[2%] h-[74%] w-[31%] bg-ink" image={HERO_IMAGES.left}>
          <Pattern className="text-white/15" />
        </Arch>

        {/* Centre arch: shows HERO_IMAGES.middle if set (cut to the arch), otherwise the Urdu word.
            The word is sized from the arch's own width so it never clips on small screens. */}
        <Arch className="@container bottom-0 left-[35%] h-full w-[34%] bg-rose" image={HERO_IMAGES.middle}>
          <Pattern className="text-white/15" />
          {!HERO_IMAGES.middle && (
            <span
              lang="ur"
              dir="rtl"
              className="absolute inset-x-0 top-[16%] block text-center font-urdu text-[30cqw] leading-[1.9] text-gold"
            >
              لباس
            </span>
          )}
        </Arch>

        <Arch className="bottom-0 left-[72%] h-[58%] w-[26%] bg-gold" image={HERO_IMAGES.right}>
          <Pattern className="text-ink/15" />
        </Arch>
        <div className="absolute inset-x-0 -bottom-[3px] h-[3px] bg-ink" />
      </div>
    </section>
  );
}

function Departments({ categories }) {
  const namesFor = (dept) =>
    categories.filter((c) => c.department === dept).map((c) => c.name).slice(0, 3).join(", ");

  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-24">
      <h2 className="text-3xl text-ink sm:text-4xl">Shop by Category</h2>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {DEPARTMENT_TILES.map((d) => (
          <Link
            key={d.key}
            to={`/shop?department=${d.key}`}
            className={cn("group relative block aspect-[3/4] overflow-hidden rounded-t-full", d.bg)}
          >
            <Pattern className={d.pattern} />
            <div className={cn("absolute inset-x-0 bottom-0 p-4 text-center sm:p-6", d.fg)}>
              <h3 className="text-2xl sm:text-3xl">{d.label}</h3>
              <p className={cn("mt-1 min-h-[2.5em] text-xs leading-snug sm:text-sm", d.sub)}>
                {namesFor(d.key)}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 group-hover:underline">
                Shop {d.label.toLowerCase()}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function ProductGrid({ products, loading, error, onRetry, count = 8, cols = "lg:grid-cols-4", isNew = false }) {
  if (error) {
    return (
      <div className="rounded-md border border-line bg-mist p-8 text-center">
        <p className="font-semibold text-ink">We could not load the products.</p>
        <p className="mt-1 text-sm text-muted">{error}</p>
        {onRetry && <Button className="mt-4" variant="dark" size="sm" onClick={onRetry}>Try again</Button>}
      </div>
    );
  }
  return (
    <div className={cn("grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3", cols)}>
      {loading
        ? Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />)
        : products.map((p) => <ProductCard key={p.id} product={p} isNew={isNew} />)}
    </div>
  );
}

function useProducts(params) {
  const [state, setState] = useState({ items: [], loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);
  const key = qs(params);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: "" }));
    api.get(`/products${key}`, { auth: false })
      .then((data) => !cancelled && setState({ items: data.items, loading: false, error: "" }))
      .catch((err) => !cancelled && setState({ items: [], loading: false, error: err.message }));
    return () => { cancelled = true; };
  }, [key, attempt]);

  return { ...state, retry: () => setAttempt((a) => a + 1) };
}

/** Two of the newest products from each department, mixed together.
 *  Products that appear in the sale section are left out, so nothing shows twice. */
function NewArrivals({ excludeIds, waiting }) {
  const [state, setState] = useState({ items: [], loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);
  const excludeKey = [...excludeIds].sort().join(",");

  useEffect(() => {
    if (waiting) return;   // wait until the sale section has loaded
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: "" }));
    Promise.all(
      DEPARTMENT_KEYS.map((department) =>
        api.get(`/products${qs({ department, sort: "newest", page_size: 8 })}`, { auth: false })
      )
    )
      .then((results) => {
        if (cancelled) return;
        const perDepartment = results.map((r) =>
          r.items.filter((p) => !excludeKey.split(",").includes(String(p.id))).slice(0, 2)
        );
        const items = [0, 1].flatMap((i) => perDepartment.map((list) => list[i]).filter(Boolean));
        setState({ items, loading: false, error: "" });
      })
      .catch((err) => !cancelled && setState({ items: [], loading: false, error: err.message }));
    return () => { cancelled = true; };
  }, [attempt, waiting, excludeKey]);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8 lg:pt-28">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-3xl text-ink sm:text-4xl">New arrivals</h2>
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-rose hover:underline">
          View all
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="mt-8">
        <ProductGrid
          isNew
          products={state.items}
          loading={state.loading || waiting}
          error={state.error}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </div>
    </section>
  );
}

function SaleBand({ items, loading, maxOff }) {
  if (!loading && items.length === 0) return null;
  return (
    <section className="mt-20 bg-gold-tint py-14 sm:py-16 lg:mt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl text-ink sm:text-4xl">
              {maxOff > 0 ? `Up to ${maxOff}% off, while stock lasts` : "Reduced prices"}
            </h2>
            <p className="mt-2 text-muted">Selected clothing and jewellery at lower prices.</p>
          </div>
          <Button as={Link} to="/shop?on_sale=true" variant="dark">
            See all sale items
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <div className="mt-8">
          <ProductGrid products={items} loading={loading} count={SALE_ITEMS_SHOWN} />
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api.get("/categories", { auth: false }).then(setCategories).catch(() => {});
  }, []);

  // Sale products are loaded once here, so the sale section and "New arrivals" agree.
  const sale = useProducts({ on_sale: true, sort: "newest", page_size: 50 });
  const { shown, maxOff } = useMemo(() => {
    const off = (p) => discountPercent(p.price, p.sale_price);
    const ranked = [...sale.items].sort((a, b) => off(b) - off(a));
    return {
      shown: ranked.slice(0, SALE_ITEMS_SHOWN),
      // The biggest discount among all sale products: the same number the cards show
      maxOff: ranked.length ? off(ranked[0]) : 0,
    };
  }, [sale.items]);
  const shownIds = useMemo(() => new Set(shown.map((p) => p.id)), [shown]);

  return (
    <>
      <Hero />
      <Departments categories={categories} />
      <NewArrivals excludeIds={shownIds} waiting={sale.loading} />
      <SaleBand items={shown} loading={sale.loading} maxOff={maxOff} />
      <ShopByOccasion />
      <Benefits />
      <Testimonials />
      <Newsletter />
    </>
  );
}
