import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/Button";

export default function ComingSoon() {
  const { pathname } = useLocation();
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-4xl text-ink">This page is not built yet</h1>
      <p className="mt-3 text-muted">
        <code className="rounded bg-mist px-1.5 py-0.5 text-sm">{pathname}</code> will be added in a later step.
      </p>
      <Button as={Link} to="/" className="mt-6" variant="dark">Back to home</Button>
    </div>
  );
}
