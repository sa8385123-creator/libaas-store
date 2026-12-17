import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useAuth } from "@/context/AuthContext";
import { EMAIL_RE } from "@/lib/validate";

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState({ email: "", password: "", remember: false });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  // Once signed in, go back to where the visitor came from, or to their home area
  if (user) return <Navigate to={from || (user.role === "admin" ? "/admin" : "/")} replace />;

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
    setFormError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!EMAIL_RE.test(form.email.trim())) next.email = "Enter a valid email address";
    if (!form.password) next.password = "Enter your password";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    setFormError("");
    try {
      const loggedIn = await login(form.email.trim(), form.password, form.remember);
      toast.success(`Welcome back, ${loggedIn.name.split(" ")[0]}`);
      // The redirect above runs by itself now that the user is set
    } catch (err) {
      setFormError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back. Sign in to see your cart and orders."
      footer={
        <>
          New to Libaas?{" "}
          <Link to="/register" state={{ from }} className="font-semibold text-rose hover:underline">
            Create an account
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
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set("email")}
          error={errors.email}
          placeholder="you@example.com"
        />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          value={form.password}
          onChange={set("password")}
          error={errors.password}
          placeholder="Your password"
        />
        <label className="flex cursor-pointer items-center gap-2.5 text-[15px] text-ink">
          <input
            type="checkbox"
            checked={form.remember}
            onChange={(e) => setForm((f) => ({ ...f, remember: e.target.checked }))}
            className="h-4 w-4 cursor-pointer accent-rose"
          />
          Keep me signed in on this device
        </label>
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          {busy ? "Signing in" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
}