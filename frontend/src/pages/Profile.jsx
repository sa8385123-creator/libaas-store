import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { PK_PHONE_RE, cleanPhone } from "@/lib/validate";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name || "", phone: user.phone || "", address: user.address || "", city: user.city || "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
    setFormError("");
  };

  const changed =
    form.name.trim() !== (user.name || "") || cleanPhone(form.phone) !== (user.phone || "") ||
    form.address.trim() !== (user.address || "") || form.city.trim() !== (user.city || "");

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = "Enter your full name";
    if (form.phone && !PK_PHONE_RE.test(cleanPhone(form.phone))) er.phone = "Use a mobile number like 03001234567";
    setErrors(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    setFormError("");
    try {
      const updated = await api.put("/auth/me", {
        name: form.name.trim(),
        phone: cleanPhone(form.phone),
        address: form.address.trim(),
        city: form.city.trim(),
      });
      setUser(updated);
      toast.success("Your details were saved");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:py-12">
      <h1 className="text-4xl text-ink sm:text-5xl">My profile</h1>
      <p className="mt-2 text-muted">Member since {formatDate(user.created_at)}. These details are filled in for you at checkout.</p>

      <form onSubmit={submit} noValidate className="mt-8 space-y-5">
        <Input label="Email" value={user.email} disabled readOnly hint="Your email is used to sign in and cannot be changed." />
        <Input label="Full name" autoComplete="name" value={form.name} onChange={set("name")} error={errors.name} />
        <Input label="Mobile number" type="tel" autoComplete="tel" placeholder="03001234567" value={form.phone} onChange={set("phone")} error={errors.phone} />
        <Input label="Street address" autoComplete="street-address" value={form.address} onChange={set("address")} error={errors.address} />
        <Input label="City" autoComplete="address-level2" value={form.city} onChange={set("city")} error={errors.city} />

        {formError && <p className="text-sm text-rose" role="alert">{formError}</p>}

        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="submit" loading={busy} disabled={!changed}>Save changes</Button>
          <Button as={Link} to="/orders" variant="outline">View my orders</Button>
        </div>
      </form>
    </div>
  );
}