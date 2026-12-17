import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SearchX, SlidersHorizontal, X } from "lucide-react";
import { Pagination } from "@/pages/shop/Pagination";
import { Filters } from "@/pages/shop/Filters";
import { Button } from "@/components/ui/Button";
import { Pattern } from "@/components/Pattern";
import { ProductCard, ProductCardSkeleton } from "@/components/ProductCard";
import { api, qs } from "@/lib/api";
import { departmentLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "name", label: "Name A to Z" },
];

/** Banner colours and a short line for each department. */
const BANNERS = {
  men: { bg: "bg-ink", fg: "text-white", sub: "text-white/80", pattern: "text-white/12", text: "Shirts, tees, denim and shalwar kameez." },
  women: { bg: "bg-rose", fg: "text-white", sub: "text-white", pattern: "text-white/15", text: "Dresses, kurtas, abayas and everyday tops." },
  children: { bg: "bg-gold", fg: "text-ink", sub: "text-ink/85", pattern: "text-ink/12", text: "Soft, easy to wash clothes for boys, girls and babies." },
  jewellery: { bg: "bg-teal-deep", fg: "text-white", sub: "text-white/80", pattern: "text-gold/25", text: "Necklaces, earrings, bangles and rings." },
  default: { bg: "bg-mist", fg: "text-ink", sub: "text-muted", pattern: "text-ink/8", text: "Clothing for the whole family, and jewellery to finish the look." },
};

/** Reads everything from the page address so links can be shared and the back button works. */
function readParams(sp) {
  return {
    q: sp.get("q") || "",
    department: sp.get("department") || "",
    category_id: sp.get("category_id") || "",
    min_price: sp.get("min_price") || "",
    max_price: sp.get("max_price") || "",
    on_sale: sp.get("on_sale") === "true",
    sort: SORTS.some((s) => s.value === sp.get("sort")) ? sp.get("sort") : "newest",
    page: Math.max(1, parseInt(sp.get("page"), 10) || 1),
  };
}

function useShopProducts(values) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);

  const query = qs({
    q: values.q || undefined,
    department: values.department || undefined,
    category_id: values.category_id || undefined,
    min_price: values.min_price || undefined,
    max_price: values.max_price || undefined,
    on_sale: values.on_sale ? true : undefined,
    sort: values.sort,
    page: values.page,
    page_size: PAGE_SIZE,
  });

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: "" }));
    api.get(`/products${query}`, { auth: false })
      .then((data) => !cancelled && setState({ data, loading: false, error: "" }))
      .catch((err) => !cancelled && setState({ data: null, loading: false, error: err.message }));
    return () => { cancelled = true; };
  }, [query, attempt]);

  return { ...state, retry: () => setAttempt((a) => a + 1) };
}

function useCategories(department) {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    // Categories only make sense inside one department
    if (!department) { setCategories([]); return; }
    let cancelled = false;
    api.get(`/categories${qs({ department })}`, { auth: false })
      .then((data) => !cancelled && setCategories(data))
      .catch(() => !cancelled && setCategories([]));
    return () => { cancelled = true; };
  }, [department]);
  return categories;
}

function Banner({ values, categoryName }) {
  const b = BANNERS[values.department] || BANNERS.default;
  let title = values.department ? departmentLabel(values.department) : "Shop all";
  if (categoryName) title = categoryName;
  if (values.q) title = `Results for "${values.q}"`;
  return (
    <section className={cn("relative overflow-hidden", b.bg)}>
      <Pattern className={b.pattern} />
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <nav aria-label="Breadcrumb" className={cn("text-sm", b.sub)}>
          <Link to="/" className="hover:underline">Home</Link>
          <span aria-hidden="true"> / </span>
          <Link to="/shop" className="hover:underline">Shop</Link>
          {values.department && !values.q && (
            <>
              <span aria-hidden="true"> / </span>
              <span>{departmentLabel(values.department)}</span>
            </>
          )}
        </nav>
        <h1 className={cn("mt-3 break-words text-4xl sm:text-5xl", b.fg)}>{title}</h1>
        {!values.q && <p className={cn("mt-3 max-w-lg text-lg", b.sub)}>{b.text}</p>}
      </div>
    </section>
  );
}

function FilterDrawer({ open, onClose, children, count }) {
  const closeRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-sans text-lg font-bold text-ink">Filters</h2>
          <button
            ref={closeRef} type="button" onClick={onClose} aria-label="Close filters"
            className="flex h-10 w-10 items-center justify-center rounded-md text-ink hover:bg-mist cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        <div className="border-t border-line p-4">
          <Button className="w-full" onClick={onClose}>
            {count === null ? "Show products" : `Show ${count} ${count === 1 ? "product" : "products"}`}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function Shop() {
  const [sp, setSp] = useSearchParams();
  const values = readParams(sp);
  const [drawer, setDrawer] = useState(false);
  const { data, loading, error, retry } = useShopProducts(values);
  const categories = useCategories(values.department);
  const topRef = useRef(null);

  const hasFilters = !!(values.q || values.department || values.category_id || values.min_price || values.max_price || values.on_sale);
  const categoryName = categories.find((c) => String(c.id) === values.category_id)?.name;

  // Change one or more filters. Changing a filter always goes back to page 1.
  const update = (changes) => {
    const next = new URLSearchParams(sp);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === "" || value === null || value === undefined || value === false) next.delete(key);
      else next.set(key, String(value));
    });
    if (!("page" in changes)) next.delete("page");
    setSp(next);
  };

  const goToPage = (page) => {
    update({ page: page > 1 ? page : "" });
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // A page number that is too high (old link, filter changed) goes back to the last real page
  useEffect(() => {
    if (data && data.pages > 0 && values.page > data.pages) update({ page: data.pages > 1 ? data.pages : "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const clearAll = () => setSp(new URLSearchParams());

  const chips = [];
  if (values.q) chips.push({ key: "q", label: `Search: ${values.q}` });
  if (values.department) chips.push({ key: "department", label: departmentLabel(values.department), also: ["category_id"] });
  if (values.category_id && categoryName) chips.push({ key: "category_id", label: categoryName });
  if (values.min_price || values.max_price) {
    chips.push({
      key: "price",
      label: `Rs. ${values.min_price || "0"} to ${values.max_price || "any"}`,
      also: ["min_price", "max_price"],
    });
  }
  if (values.on_sale) chips.push({ key: "on_sale", label: "On sale" });

  const removeChip = (chip) => {
    const keys = chip.also || [chip.key];
    update(Object.fromEntries(keys.map((k) => [k, ""])));
  };

  const filters = (idPrefix) => (
    <Filters
      idPrefix={idPrefix}
      values={values}
      categories={categories}
      onChange={update}
      onClear={clearAll}
      hasFilters={hasFilters}
    />
  );

  const total = data?.total ?? null;
  const first = data ? (data.page - 1) * PAGE_SIZE + 1 : 0;
  const last = data ? first + data.items.length - 1 : 0;

  return (
    <>
      <Banner values={values} categoryName={categoryName} />

      <div ref={topRef} className="mx-auto max-w-7xl scroll-mt-28 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-10">
          <aside className="hidden lg:block" aria-label="Filters">
            <div className="sticky top-28">{filters("d")}</div>
          </aside>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px] text-muted" aria-live="polite">
                {loading && !data ? "Loading products" : total === 0 ? "No products" : total !== null ? `Showing ${first} to ${last} of ${total}` : ""}
              </p>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setDrawer(true)}>
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  Filters{chips.length ? ` (${chips.length})` : ""}
                </Button>
                <label className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span className="hidden sm:inline">Sort by</span>
                  <select
                    value={values.sort}
                    onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}
                    aria-label="Sort products"
                    className="h-9 cursor-pointer rounded-md border border-line bg-white px-2.5 text-sm font-normal text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-rose/30"
                  >
                    {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </label>
              </div>
            </div>

            {chips.length > 0 && (
              <ul className="mt-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
                {chips.map((chip) => (
                  <li key={chip.key}>
                    <button
                      type="button" onClick={() => removeChip(chip)}
                      aria-label={`Remove filter: ${chip.label}`}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-mist py-1 pl-3 pr-2 text-sm text-ink hover:bg-line"
                    >
                      {chip.label}
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={clearAll} className="cursor-pointer px-2 text-sm font-semibold text-rose hover:underline">
                    Clear all
                  </button>
                </li>
              </ul>
            )}

            <div className="mt-6">
              {error ? (
                <div className="rounded-md border border-line bg-mist px-6 py-12 text-center" role="alert">
                  <p className="font-semibold text-ink">We could not load the products</p>
                  <p className="mt-1 text-muted">{error}</p>
                  <Button className="mt-5" variant="dark" onClick={retry}>Try again</Button>
                </div>
              ) : loading && !data ? (
                <Grid>{Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}</Grid>
              ) : data.items.length === 0 ? (
                <div className="rounded-md border border-line bg-mist px-6 py-14 text-center">
                  <SearchX className="mx-auto h-9 w-9 text-muted" aria-hidden="true" />
                  <p className="mt-4 font-display text-2xl text-ink">Nothing matches that</p>
                  <p className="mx-auto mt-2 max-w-sm text-muted">
                    Try a different word, a wider price range, or remove a filter.
                  </p>
                  {hasFilters && <Button className="mt-6" variant="dark" onClick={clearAll}>Clear all filters</Button>}
                </div>
              ) : (
                <div className={cn("transition-opacity", loading && "opacity-50")} aria-busy={loading}>
                  <Grid>{data.items.map((p) => <ProductCard key={p.id} product={p} />)}</Grid>
                </div>
              )}
            </div>

            {data && <Pagination page={data.page} pages={data.pages} onPage={goToPage} />}
          </div>
        </div>
      </div>

      <FilterDrawer open={drawer} onClose={() => setDrawer(false)} count={total}>
        {filters("m")}
      </FilterDrawer>
    </>
  );
}

function Grid({ children }) {
  return <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">{children}</div>;
}