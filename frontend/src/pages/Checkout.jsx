import { useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Banknote, CreditCard, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { OrderSummary } from "@/pages/Cart";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { api } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { PK_PHONE_RE, cleanPhone } from "@/lib/validate";
import { cn } from "@/lib/utils";

const METHODS = [
  { key: "cod", label: "Cash on delivery", hint: "Pay the rider when your order arrives", Icon: Banknote },
  { key: "card", label: "Debit or credit card", hint: "Test mode. Nothing is charged", Icon: CreditCard },
  { key: "jazzcash", label: "JazzCash", hint: "Test mode. Nothing is charged", Icon: Smartphone },
];

function luhnOk(number) {
  let sum = 0;
  [...number].reverse().forEach((ch, i) => {
    let d = Number(ch);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  });
  return sum % 10 === 0;
}

/** Groups card digits as 4242 4242 4242 4242 while typing. */
const formatCard = (v) => v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
/** Adds the slash in MM/YY while typing. */
const formatExpiry = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

export default function Checkout() {
  const { user } = useAuth();
  const { cart, loading, refresh } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || "", phone: user?.phone || "", address: user?.address || "", city: user?.city || "",
    method: "cod", card: "", expiry: "", cvv: "", jazz: user?.phone || "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const placed = useRef(false);   // once the order is in, the emptied bag must not bounce us to /cart

  if (!loading && cart.items.length === 0 && !placed.current) return <Navigate to="/cart" replace />;

  const set = (field, format) => (e) => {
    const value = format ? format(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
    setFormError("");
  };

  const validate = () => {
    const er = {};
    if (form.name.trim().length < 2) er.name = "Enter the name of the person receiving the order";
    if (!PK_PHONE_RE.test(cleanPhone(form.phone))) er.phone = "Use a mobile number like 03001234567";
    if (form.address.trim().length < 5) er.address = "Enter your full street address";
    if (form.city.trim().length < 2) er.city = "Enter your city";

    if (form.method === "card") {
      const digits = form.card.replace(/\s/g, "");
      if (digits.length < 13 || !luhnOk(digits)) er.card = "Enter a valid card number";
      const m = form.expiry.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
      if (!m) er.expiry = "Use MM/YY";
      else {
        const now = new Date();
        if (2000 + Number(m[2]) < now.getFullYear() || (2000 + Number(m[2]) === now.getFullYear() && Number(m[1]) < now.getMonth() + 1)) {
          er.expiry = "This card has expired";
        }
      }
      if (!/^\d{3,4}$/.test(form.cvv)) er.cvv = "3 or 4 digits";
    }
    if (form.method === "jazzcash" && !PK_PHONE_RE.test(cleanPhone(form.jazz))) {
      er.jazz = "Use a JazzCash number like 03001234567";
    }
    return er;
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) {
      document.getElementById(`co-${Object.keys(er)[0]}`)?.focus();
      return;
    }

    setBusy(true);
    setFormError("");
    try {
      const body = {
        shipping_name: form.name.trim(),
        shipping_phone: cleanPhone(form.phone),
        shipping_address: form.address.trim(),
        shipping_city: form.city.trim(),
        payment_method: form.method,
      };
      if (form.method === "card") {
        body.card_number = form.card.replace(/\s/g, "");
        body.card_expiry = form.expiry;
        body.card_cvv = form.cvv;
      }
      if (form.method === "jazzcash") body.jazzcash_number = cleanPhone(form.jazz);

      const order = await api.post("/orders/checkout", body);
      placed.current = true;
      toast.dismiss();   // clear any earlier error message
      navigate(`/order-placed/${order.id}`, { replace: true });
      refresh();
    } catch (err) {
      setFormError(err.message);
      toast.error(err.message);
      refresh();   // stock may have changed
      setBusy(false);
    }
  };

  const hasProblem = cart.items.some((i) => !i.in_stock);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <h1 className="text-4xl text-ink sm:text-5xl">Checkout</h1>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-10">
          <section aria-labelledby="ship-title">
            <h2 id="ship-title" className="font-sans text-xl font-bold text-ink">Delivery details</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Input id="co-name" label="Full name" autoComplete="name" value={form.name} onChange={set("name")} error={errors.name} />
              <Input id="co-phone" label="Mobile number" type="tel" autoComplete="tel" placeholder="03001234567" value={form.phone} onChange={set("phone")} error={errors.phone} />
              <div className="sm:col-span-2">
                <Input id="co-address" label="Street address" autoComplete="street-address" placeholder="House, street, area" value={form.address} onChange={set("address")} error={errors.address} />
              </div>
              <Input id="co-city" label="City" autoComplete="address-level2" value={form.city} onChange={set("city")} error={errors.city} />
            </div>
          </section>

          <section aria-labelledby="pay-title">
            <h2 id="pay-title" className="font-sans text-xl font-bold text-ink">Payment</h2>
            <div className="mt-5 space-y-3" role="radiogroup" aria-labelledby="pay-title">
              {METHODS.map(({ key, label, hint, Icon }) => {
                const selected = form.method === key;
                return (
                  <div key={key} className={cn("rounded-md border transition-colors", selected ? "border-rose bg-rose-tint/40" : "border-line")}>
                    <label className="flex cursor-pointer items-center gap-4 p-4">
                      <input
                        type="radio" name="method" value={key} checked={selected}
                        onChange={() => { setForm((f) => ({ ...f, method: key })); setErrors({}); setFormError(""); }}
                        className="h-4 w-4 cursor-pointer accent-rose"
                      />
                      <Icon className="h-6 w-6 shrink-0 text-ink" aria-hidden="true" />
                      <span>
                        <span className="block font-semibold text-ink">{label}</span>
                        <span className="block text-sm text-muted">{hint}</span>
                      </span>
                    </label>

                    {selected && key === "card" && (
                      <div className="grid gap-4 border-t border-line p-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <Input id="co-card" label="Card number" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242"
                            value={form.card} onChange={set("card", formatCard)} error={errors.card} />
                        </div>
                        <Input id="co-expiry" label="Expiry" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY"
                          value={form.expiry} onChange={set("expiry", formatExpiry)} error={errors.expiry} />
                        <Input id="co-cvv" label="CVV" inputMode="numeric" autoComplete="cc-csc" placeholder="123" maxLength={4}
                          value={form.cvv} onChange={set("cvv", (v) => v.replace(/\D/g, ""))} error={errors.cvv} />
                        <p className="text-sm text-muted sm:col-span-2">
                          This is a demo. Use test card 4242 4242 4242 4242 with any future date. Card details are never saved.
                        </p>
                      </div>
                    )}

                    {selected && key === "jazzcash" && (
                      <div className="border-t border-line p-4">
                        <Input id="co-jazz" label="JazzCash mobile number" type="tel" placeholder="03001234567"
                          value={form.jazz} onChange={set("jazz")} error={errors.jazz} />
                        <p className="mt-2 text-sm text-muted">This is a demo. No money is taken.</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {formError && (
            <p className="rounded-md border border-rose/40 bg-rose-tint px-4 py-3 text-[15px] text-rose-dark" role="alert">{formError}</p>
          )}
        </div>

        <div className="lg:sticky lg:top-28">
          <OrderSummary subtotal={cart.subtotal}>
            <ul className="mt-5 max-h-56 space-y-2 overflow-y-auto border-t border-line pt-4 text-sm" aria-label="Items in your order">
              {cart.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span className="text-ink">{i.name}{i.size ? ` (${i.size})` : ""} × {i.quantity}</span>
                  <span className="whitespace-nowrap text-muted">{formatPrice(i.line_total)}</span>
                </li>
              ))}
            </ul>
            <Button type="submit" size="lg" className="mt-5 w-full" loading={busy} disabled={hasProblem}>
              {form.method === "cod" ? "Place order" : "Pay and place order"}
            </Button>
            {hasProblem && (
              <p className="mt-2 text-sm text-rose">Some items are out of stock. <Link to="/cart" className="font-semibold underline">Update your cart</Link>.</p>
            )}
          </OrderSummary>
        </div>
      </form>
    </div>
  );
}