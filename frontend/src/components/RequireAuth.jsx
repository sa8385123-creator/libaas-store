import { Navigate, Outlet, useLocation } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

function Loading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-muted" role="status">
      <LoaderCircle className="h-6 w-6 animate-spin" aria-label="Loading" />
    </div>
  );
}

/** Sends visitors who are not signed in to the sign in page, then back again. */
export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

/** Only admins can pass. Everyone else goes back to the home page. */
export function RequireAdmin() {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
