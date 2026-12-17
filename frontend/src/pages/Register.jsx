import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useAuth } from "@/context/AuthContext";
import { EMAIL_RE, PK_PHONE_RE, cleanPhone } from "@/lib/validate";

export default function Register() {
  const { user, register } = useAuth();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from || "/"} replace />;

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
    setFormError("");
  };

  const validate = () => {
    const er = {};
    if (form.name.trim().length < 2) er.name = "Enter your full name";
    if (!EMAIL_RE.test(form.email.trim())) er.email = "Enter a valid email address";
    if (form.phone && !PK_PHONE_RE.test(cleanPhone(form.phone))) {
      er.phone = "Use a mobile number like 03001234567";
    }
    if (form.password.length < 6) er.password = "Use at least 6 characters";
    if (form.confirm !== form.password) er.confirm = "The passwords do not match";
    return er;
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setFormError("");
    try {
      const created = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone ? cleanPhone(form.phone) : null,
      });
      toast.success(`Welcome to Libaas, ${created.name.split(" ")[0]}`);
      // The redirect above runs by itself now that the user is set
    } catch (err) {
      if (err.status === 409) setErrors({ email: "This email already has an account. Try signing in." });
      else setFormError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a minute. You can check out as soon as you are done."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" state={{ from }} className="font-semibold text-rose hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {formError && (
          <div role="alert" className="rounded-md border border-rose/30 bg-rose-tint px-4 py-3 text-sm text-rose-dark">
            {formError}
          </div>
        )}
        <Input label="Full name" autoComplete="name" value={form.name} onChange={set("name")} error={errors.name} />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set("email")}
          error={errors.email}
          placeholder="you@example.com"
        />
        <Input
          label="Mobile number (optional)"
          type="tel"
          autoComplete="tel"
          value={form.phone}
          onChange={set("phone")}
          error={errors.phone}
          placeholder="03001234567"
          hint="We only use it for delivery."
        />
        <PasswordInput
          label="Password"
          autoComplete="new-password"
          value={form.password}
          onChange={set("password")}
          error={errors.password}
          hint="At least 6 characters."
        />
        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={set("confirm")}
          error={errors.confirm}
        />
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          {busy ? "Creating your account" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}
