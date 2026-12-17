import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ProductImage } from "@/components/ProductImage";
import { api } from "@/lib/api";
import { DEPARTMENTS } from "@/lib/format";
import { cn } from "@/lib/utils";

const ADULT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const KIDS_SIZES = ["0-6M", "6-12M", "1-2Y", "2-3Y", "4-5Y", "6-7Y", "8-9Y", "10-12Y"];
const MAX_IMAGE_MB = 5;

const field = "w-full rounded-md border border-line bg-white text-[15px] text-ink transition-colors hover:border-ink/40 focus:border-ink focus:outline-none focus:ring-2 focus:ring-rose/30";

function toForm(product) {
  return {
    name: product?.name ?? "",
    description: product?.description ?? "",
    category_id: product ? String(product.category_id) : "",
    price: product ? String(product.price) : "",
    sale_price: product?.sale_price != null ? String(product.sale_price) : "",
    stock: product ? String(product.stock) : "",
    sizes: product?.sizes ?? [],
    material: product?.material ?? "",
    image_url: product?.image_url ?? null,
    is_active: product?.is_active ?? true,
  };
}

/** Slide-over form for adding or editing a product. */
export function ProductForm({ product, categories, onClose, onSaved }) {
  const [form, setForm] = useState(() => toForm(product));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [customSize, setCustomSize] = useState("");
  const firstRef = useRef(null);
  const fileRef = useRef(null);

  const category = categories.find((c) => String(c.id) === form.category_id);
  const dept = category?.department;
  const isJewellery = dept === "jewellery";
  const presets = dept === "children" ? KIDS_SIZES : ADULT_SIZES;
  const sizeChoices = useMemo(() => [...new Set([...presets, ...form.sizes])], [presets, form.sizes]);

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const set = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
    setFormError("");
  };

  const toggleSize = (s) =>
    setForm((f) => ({ ...f, sizes: f.sizes.includes(s) ? f.sizes.filter((x) => x !== s) : [...f.sizes, s] }));

  const addCustomSize = () => {
    const s = customSize.trim().toUpperCase();
    if (s && !form.sizes.includes(s)) setForm((f) => ({ ...f, sizes: [...f.sizes, s] }));
    setCustomSize("");
  };

  const pickImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrors((er) => ({ ...er, image: "Use a JPG, PNG or WEBP image" }));
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setErrors((er) => ({ ...er, image: `The image is larger than ${MAX_IMAGE_MB} MB` }));
      return;
    }
    setUploading(true);
    setErrors((er) => ({ ...er, image: undefined }));
    try {
      const { image_url } = await api.upload(file);
      setForm((f) => ({ ...f, image_url }));
    } catch (err) {
      setErrors((er) => ({ ...er, image: err.message }));
    } finally {
      setUploading(false);
    }
  };

  const validate = () => {
    const er = {};
    if (form.name.trim().length < 2) er.name = "Enter the product name";
    if (!form.category_id) er.category_id = "Choose a category";
    const price = Number(form.price);
    if (!form.price || !(price > 0)) er.price = "Enter a price above 0";
    if (form.sale_price !== "") {
      const sale = Number(form.sale_price);
      if (!(sale > 0)) er.sale_price = "Enter a price above 0, or leave empty";
      else if (price > 0 && sale >= price) er.sale_price = "Must be lower than the normal price";
    }
    if (form.stock === "" || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) er.stock = "Enter 0 or more";
    return er;
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) {
      document.getElementById(`pf-${Object.keys(er)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    setFormError("");
    const body = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      category_id: Number(form.category_id),
      price: Number(form.price),
      sale_price: form.sale_price === "" ? null : Number(form.sale_price),
      stock: Number(form.stock),
      sizes: isJewellery || form.sizes.length === 0 ? null : form.sizes.join(","),
      material: isJewellery ? form.material.trim() || null : null,
      image_url: form.image_url,
      is_active: form.is_active,
    };
    try {
      const saved = product ? await api.put(`/admin/products/${product.id}`, body) : await api.post("/admin/products", body);
      toast.success(product ? "Product saved" : "Product added");
      onSaved(saved);
    } catch (err) {
      setFormError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="pf-title">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden="true" />
      <form onSubmit={submit} noValidate className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="pf-title" className="font-sans text-xl font-bold text-ink">{product ? "Edit product" : "Add a product"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md hover:bg-mist">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Photo */}
          <div>
            <p className="text-sm font-semibold text-ink">Photo</p>
            <div className="mt-2 flex items-start gap-4">
              <div className="h-36 w-28 shrink-0 overflow-hidden rounded-md bg-mist">
                <ProductImage src={form.image_url} name={form.name || "New product"} department={dept || "women"} />
              </div>
              <div className="min-w-0">
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickImage} className="sr-only" id="pf-image-file" />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" loading={uploading} onClick={() => fileRef.current?.click()}>
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    {form.image_url ? "Change photo" : "Upload photo"}
                  </Button>
                  {form.image_url && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setForm((f) => ({ ...f, image_url: null }))}>
                      <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                    </Button>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted">JPG, PNG or WEBP, up to {MAX_IMAGE_MB} MB. A tall photo (3 by 4) looks best.</p>
                {errors.image && <p className="mt-1 text-sm text-rose" role="alert">{errors.image}</p>}
              </div>
            </div>
          </div>

          <Input id="pf-name" ref={firstRef} label="Product name" value={form.name} onChange={set("name")} error={errors.name} maxLength={150} />

          <div className="space-y-1.5">
            <label htmlFor="pf-category_id" className="block text-sm font-semibold text-ink">Category</label>
            <select
              id="pf-category_id" value={form.category_id} onChange={set("category_id")}
              aria-invalid={errors.category_id ? "true" : undefined}
              className={cn(field, "h-11 cursor-pointer px-3", errors.category_id && "border-rose")}
            >
              <option value="">Choose a category</option>
              {DEPARTMENTS.map((d) => (
                <optgroup key={d.key} label={d.label}>
                  {categories.filter((c) => c.department === d.key).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </optgroup>
              ))}
            </select>
            {errors.category_id && <p className="text-sm text-rose">{errors.category_id}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pf-description" className="block text-sm font-semibold text-ink">Description</label>
            <textarea id="pf-description" rows={3} value={form.description} onChange={set("description")} className={cn(field, "px-3.5 py-2.5")} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input id="pf-price" label="Price (Rs.)" type="number" inputMode="numeric" min="0" value={form.price} onChange={set("price")} error={errors.price} />
            <Input id="pf-sale_price" label="Sale price" type="number" inputMode="numeric" min="0" placeholder="Optional" value={form.sale_price} onChange={set("sale_price")} error={errors.sale_price} />
            <Input id="pf-stock" label="In stock" type="number" inputMode="numeric" min="0" value={form.stock} onChange={set("stock")} error={errors.stock} />
          </div>

          {isJewellery ? (
            <Input id="pf-material" label="Material" placeholder="Gold plated brass" value={form.material} onChange={set("material")} maxLength={80} />
          ) : category ? (
            <div>
              <p className="text-sm font-semibold text-ink">Sizes</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {sizeChoices.map((s) => (
                  <button
                    key={s} type="button" role="checkbox" aria-checked={form.sizes.includes(s)} onClick={() => toggleSize(s)}
                    className={cn(
                      "h-9 min-w-11 cursor-pointer rounded-md border px-3 text-sm font-semibold transition-colors",
                      form.sizes.includes(s) ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex max-w-xs gap-2">
                <input
                  value={customSize} onChange={(e) => setCustomSize(e.target.value)} aria-label="Add another size"
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomSize(); } }}
                  placeholder="Other size, such as 32" maxLength={12} className={cn(field, "h-9 px-3 text-sm")}
                />
                <Button type="button" variant="subtle" size="sm" onClick={addCustomSize}><Plus className="h-4 w-4" aria-hidden="true" /> Add</Button>
              </div>
              <p className="mt-2 text-sm text-muted">Leave all sizes off for one-size items.</p>
            </div>
          ) : (
            <p className="text-sm text-muted">Choose a category to set sizes.</p>
          )}

          <label className="flex cursor-pointer items-start gap-3 rounded-md border border-line p-4">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} className="mt-1 h-4 w-4 cursor-pointer accent-rose" />
            <span>
              <span className="block font-semibold text-ink">Show in the store</span>
              <span className="block text-sm text-muted">Turn off to hide the product from customers without deleting it.</span>
            </span>
          </label>

          {formError && <p className="rounded-md border border-rose/40 bg-rose-tint px-4 py-3 text-[15px] text-rose-dark" role="alert">{formError}</p>}
        </div>

        <div className="flex justify-end gap-3 border-t border-line px-6 py-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" loading={busy} disabled={uploading}>{product ? "Save changes" : "Add product"}</Button>
        </div>
      </form>
    </div>
  );
}