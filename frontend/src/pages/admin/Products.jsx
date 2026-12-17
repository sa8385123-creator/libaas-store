import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Pencil, Plus, Search, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { ProductForm } from "@/components/admin/ProductForm";
import { Pagination } from "@/pages/shop/Pagination";
import { ProductImage } from "@/components/ProductImage";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { DEPARTMENTS, departmentLabel, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const LOW_STOCK = 10;   // same limit the dashboard uses

const VIEWS = [
  { key: "all", label: "All" },
  { key: "sale", label: "On sale" },
  { key: "low", label: "Low stock" },
  { key: "hidden", label: "Hidden" },
];

function StockPill({ stock }) {
  if (stock === 0) return <span className="rounded-full bg-rose-tint px-2.5 py-0.5 text-sm font-semibold text-rose-dark">Sold out</span>;
  if (stock <= LOW_STOCK) return <span className="rounded-full bg-gold-tint px-2.5 py-0.5 text-sm font-semibold text-ink">{stock} left</span>;
  return <span className="text-[15px] text-ink">{stock}</span>;
}

function IconButton({ label, onClick, children, danger }) {
  return (
    <button
      type="button" onClick={onClick} aria-label={label} title={label}
      className={cn(
        "flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-mist",
        danger ? "hover:text-rose" : "hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

function ConfirmDelete({ product, busy, onCancel, onConfirm }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="del-title">
      <div className="absolute inset-0 bg-ink/50" onClick={onCancel} aria-hidden="true" />
      <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-2xl">
        <h2 id="del-title" className="font-sans text-xl font-bold text-ink">Delete {product.name}?</h2>
        <p className="mt-2 text-[15px] text-muted">
          This removes it from the store and from any cart. If customers have already ordered it, it is hidden instead so their order history stays correct.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button ref={ref} variant="outline" onClick={onCancel} disabled={busy}>Keep product</Button>
          <Button onClick={onConfirm} loading={busy}>Delete</Button>
        </div>
      </div>
    </div>
  );
}

export default function Products() {
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [view, setView] = useState("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);      // null, "new" or a product
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, cats] = await Promise.all([api.get("/admin/products"), api.get("/categories", { auth: false })]);
      setProducts(list);
      setCategories(cats);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    if (!products) return [];
    const needle = q.trim().toLowerCase();
    return products.filter((p) => {
      if (needle && !p.name.toLowerCase().includes(needle) && !p.category_name.toLowerCase().includes(needle)) return false;
      if (dept && p.department !== dept) return false;
      if (view === "sale") return p.sale_price !== null;
      if (view === "low") return p.stock <= LOW_STOCK;
      if (view === "hidden") return !p.is_active;
      return true;
    });
  }, [products, q, dept, view]);

  useEffect(() => setPage(1), [q, dept, view]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const shown = filtered.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);

  const counts = useMemo(() => {
    const c = { "": products?.length ?? 0 };
    DEPARTMENTS.forEach((d) => { c[d.key] = products?.filter((p) => p.department === d.key).length ?? 0; });
    return c;
  }, [products]);

  const toBody = (p, changes) => ({
    name: p.name, description: p.description, category_id: p.category_id, price: p.price, sale_price: p.sale_price,
    stock: p.stock, sizes: p.sizes.length ? p.sizes.join(",") : null, material: p.material, image_url: p.image_url,
    is_active: p.is_active, ...changes,
  });

  const toggleVisible = async (p) => {
    try {
      const saved = await api.put(`/admin/products/${p.id}`, toBody(p, { is_active: !p.is_active }));
      setProducts((list) => list.map((x) => (x.id === p.id ? saved : x)));
      toast.success(saved.is_active ? `${p.name} is now shown in the store` : `${p.name} is now hidden`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      const res = await api.del(`/admin/products/${deleting.id}`);
      toast.success(res.message);
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onSaved = (saved) => {
    setEditing(null);
    setProducts((list) => (list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...list]));
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl text-ink">Products</h1>
          <p className="mt-1 text-muted">Add products, upload photos, and keep prices and stock up to date.</p>
        </div>
        <Button onClick={() => setEditing("new")} disabled={!products}><Plus className="h-4 w-4" aria-hidden="true" /> Add product</Button>
      </div>

      {error && !products ? (
        <div className="mt-8 rounded-lg border border-line bg-white px-6 py-14 text-center" role="alert">
          <p className="font-semibold text-ink">We could not load the products</p>
          <p className="mt-1 text-muted">{error}</p>
          <Button className="mt-5" variant="dark" onClick={load}>Try again</Button>
        </div>
      ) : !products ? (
        <div className="mt-8 space-y-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="relative min-w-60 flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or category" aria-label="Search products"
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

          <div role="group" aria-label="Category" className="mt-4 flex flex-wrap gap-2">
            {[{ key: "", label: "All Categories" }, ...DEPARTMENTS].map((d) => (
              <button key={d.key} type="button" aria-pressed={dept === d.key} onClick={() => setDept(d.key)}
                className={cn("cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors", dept === d.key ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink")}>
                {d.label} <span className={dept === d.key ? "text-white/80" : "text-muted"}>{counts[d.key]}</span>
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="mt-6 rounded-lg border border-line bg-white px-6 py-16 text-center">
              <p className="font-display text-2xl text-ink">No products match</p>
              <p className="mt-2 text-muted">Try another word or clear a filter.</p>
              {(q || dept || view !== "all") && <Button className="mt-5" variant="dark" onClick={() => { setQ(""); setDept(""); setView("all"); }}>Clear filters</Button>}
            </div>
          ) : (
            <div className="relative mt-6 overflow-x-auto rounded-lg border border-line bg-white">
              <table className="w-full min-w-[760px] text-left">
                <thead className="border-b border-line bg-mist text-sm text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Price</th>
                    <th className="px-4 py-3 font-semibold">Stock</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p) => (
                    <tr key={p.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-16 w-12 shrink-0 overflow-hidden rounded-sm bg-mist">
                            <ProductImage src={p.image_url} name={p.name} department={p.department} />
                          </div>
                          <div className="min-w-0">
                            <Link to={`/product/${p.id}`} className="block truncate font-semibold text-ink hover:text-rose">{p.name}</Link>
                            <p className="text-sm text-muted">{p.category_name} · {departmentLabel(p.department)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-semibold text-ink">{formatPrice(p.final_price)}</span>
                        {p.sale_price !== null && <span className="block text-sm text-muted line-through">{formatPrice(p.price)}</span>}
                      </td>
                      <td className="px-4 py-3"><StockPill stock={p.stock} /></td>
                      <td className="px-4 py-3">
                        {p.is_active
                          ? <span className="rounded-full bg-teal-tint px-2.5 py-0.5 text-sm font-semibold text-teal-deep">Shown</span>
                          : <span className="rounded-full bg-mist px-2.5 py-0.5 text-sm font-semibold text-muted">Hidden</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-0.5">
                          <IconButton label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil className="h-4 w-4" aria-hidden="true" /></IconButton>
                          <IconButton label={p.is_active ? `Hide ${p.name}` : `Show ${p.name}`} onClick={() => toggleVisible(p)}>
                            {p.is_active ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                          </IconButton>
                          <IconButton label={`Delete ${p.name}`} danger onClick={() => setDeleting(p)}><Trash2 className="h-4 w-4" aria-hidden="true" /></IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-3 flex items-center gap-2 text-sm text-muted">
            {filtered.length > 0 && <>Showing {(Math.min(page, pages) - 1) * PAGE_SIZE + 1} to {(Math.min(page, pages) - 1) * PAGE_SIZE + shown.length} of {filtered.length} products</>}
            {products.some((p) => p.stock <= LOW_STOCK && p.is_active) && view !== "low" && (
              <button type="button" onClick={() => setView("low")} className="ml-auto inline-flex cursor-pointer items-center gap-1.5 font-semibold text-rose-dark hover:underline">
                <TriangleAlert className="h-4 w-4" aria-hidden="true" /> Some items are low on stock
              </button>
            )}
          </p>
          <Pagination page={Math.min(page, pages)} pages={pages} onPage={setPage} />
        </>
      )}

      {editing && (
        <ProductForm
          product={editing === "new" ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
        />
      )}
      {deleting && <ConfirmDelete product={deleting} busy={busy} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />}
    </div>
  );
}