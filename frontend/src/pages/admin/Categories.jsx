import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { DEPARTMENTS } from "@/lib/format";
import { cn } from "@/lib/utils";

const TONES = {
  men: "bg-ink text-white",
  women: "bg-rose text-white",
  children: "bg-gold text-ink",
  jewellery: "bg-teal-deep text-white",
};

function CategoryDialog({ category, department, onClose, onSaved }) {
  const [name, setName] = useState(category?.name ?? "");
  const [dept, setDept] = useState(category?.department ?? department ?? "men");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) { setError("Enter a name with at least 2 letters"); return; }
    setBusy(true);
    setError("");
    try {
      const body = { name: name.trim(), department: dept };
      const saved = category ? await api.put(`/admin/categories/${category.id}`, body) : await api.post("/admin/categories", body);
      toast.success(category ? "Category saved" : "Category added");
      onSaved(saved);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="cat-title">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden="true" />
      <form onSubmit={submit} noValidate className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-2xl">
        <h2 id="cat-title" className="font-sans text-xl font-bold text-ink">{category ? "Edit category" : "Add a category"}</h2>
        <div className="mt-5 space-y-5">
          <Input ref={ref} label="Name" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} maxLength={80} placeholder="Winter Coats" error={error} />
          <div className="space-y-1.5">
            <label htmlFor="cat-dept" className="block text-sm font-semibold text-ink">Category</label>
            <select
              id="cat-dept" value={dept} onChange={(e) => setDept(e.target.value)}
              className="h-11 w-full cursor-pointer rounded-md border border-line bg-white px-3 text-[15px] text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-rose/30"
            >
              {DEPARTMENTS.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" loading={busy}>{category ? "Save changes" : "Add category"}</Button>
        </div>
      </form>
    </div>
  );
}

export default function Categories() {
  const [categories, setCategories] = useState(null);
  const [counts, setCounts] = useState({});
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);       // { category?, department? }
  const [deleting, setDeleting] = useState(null);   // category id awaiting confirmation
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [cats, products] = await Promise.all([api.get("/categories", { auth: false }), api.get("/admin/products")]);
      const c = {};
      products.forEach((p) => { c[p.category_id] = (c[p.category_id] || 0) + 1; });
      setCategories(cats);
      setCounts(c);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const byDept = useMemo(() => {
    const m = {};
    DEPARTMENTS.forEach((d) => { m[d.key] = (categories || []).filter((c) => c.department === d.key); });
    return m;
  }, [categories]);

  const remove = async (c) => {
    setBusyId(c.id);
    try {
      await api.del(`/admin/categories/${c.id}`);
      toast.success(`${c.name} was deleted`);
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl text-ink">Categories</h1>
          <p className="mt-1 text-muted">The groups your products are sorted into. Customers see them as filters in the shop.</p>
        </div>
        <Button onClick={() => setDialog({})} disabled={!categories}><Plus className="h-4 w-4" aria-hidden="true" /> Add category</Button>
      </div>

      {error && !categories ? (
        <div className="mt-8 rounded-lg border border-line bg-white px-6 py-14 text-center" role="alert">
          <p className="font-semibold text-ink">We could not load the categories</p>
          <p className="mt-1 text-muted">{error}</p>
          <Button className="mt-5" variant="dark" onClick={load}>Try again</Button>
        </div>
      ) : !categories ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-56" />)}</div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {DEPARTMENTS.map((d) => (
            <section key={d.key} aria-labelledby={`dept-${d.key}`} className="overflow-hidden rounded-lg border border-line bg-white">
              <div className={cn("flex items-center justify-between px-5 py-4", TONES[d.key])}>
                <h2 id={`dept-${d.key}`} className="font-sans text-lg font-bold">{d.label}</h2>
                <span className="text-sm font-semibold">{byDept[d.key].length} {byDept[d.key].length === 1 ? "category" : "categories"}</span>
              </div>
              {byDept[d.key].length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted">No categories yet</p>
              ) : (
                <ul className="divide-y divide-line">
                  {byDept[d.key].map((c) => {
                    const n = counts[c.id] || 0;
                    return (
                      <li key={c.id} className="px-5 py-3">
                        {deleting === c.id ? (
                          <div role="alertdialog" aria-label={`Delete ${c.name}`}>
                            <p className="text-[15px] font-semibold text-ink">Delete {c.name}?</p>
                            <div className="mt-2 flex gap-2">
                              <Button size="sm" onClick={() => remove(c)} loading={busyId === c.id}>Delete</Button>
                              <Button size="sm" variant="outline" onClick={() => setDeleting(null)} disabled={busyId === c.id}>Keep</Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[15px] font-semibold text-ink">{c.name}</p>
                              <p className="text-sm text-muted">{n} {n === 1 ? "product" : "products"}</p>
                            </div>
                            <button type="button" onClick={() => setDialog({ category: c })} aria-label={`Edit ${c.name}`} title="Edit"
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-mist hover:text-ink">
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button" disabled={n > 0} onClick={() => setDeleting(c.id)}
                              aria-label={n > 0 ? `${c.name} cannot be deleted while it has products` : `Delete ${c.name}`}
                              title={n > 0 ? "Move or delete its products first" : "Delete"}
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-mist hover:text-rose disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-muted"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="border-t border-line px-5 py-3">
                <button type="button" onClick={() => setDialog({ department: d.key })} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-rose hover:underline">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Add to {d.label}
                </button>
              </div>
            </section>
          ))}
        </div>
      )}

      {dialog && (
        <CategoryDialog
          category={dialog.category} department={dialog.department}
          onClose={() => setDialog(null)}
          onSaved={() => { setDialog(null); load(); }}
        />
      )}
    </div>
  );
}