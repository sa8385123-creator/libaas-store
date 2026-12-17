import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Pattern } from "@/components/Pattern";
import { subscribeToOffers } from "@/lib/newsletter";
import { EMAIL_RE } from "@/lib/validate";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError("Enter a valid email address");
      return;
    }
    setBusy(true);
    try {
      await subscribeToOffers(value);   // TODO: real API call, see src/lib/newsletter.js
      toast.success("You are on the list. We will email you about new arrivals and offers.");
      setEmail("");
      setError("");
    } catch (err) {
      setError(err.message || "Could not sign you up. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8 lg:pt-28">
      <div className="relative overflow-hidden rounded-md bg-rose-tint px-6 py-10 sm:px-12 sm:py-14">
        <Pattern className="text-rose/10" />
        <div className="relative grid items-center gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl text-ink sm:text-4xl">New arrivals and offers, by email</h2>
            <p className="mt-3 max-w-md text-muted">
              One short email when new pieces arrive or prices drop. Leave any time.
            </p>
          </div>
          <form onSubmit={submit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(""); }}
                error={error}
              />
            </div>
            <Button type="submit" loading={busy} className="sm:mt-[26px]">
              {busy ? "Signing up" : "Sign me up"}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
