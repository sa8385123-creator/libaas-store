import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { LayoutDashboard, LogOut, Menu, Package, ShoppingBag, Store, Tags, Users, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

function Brand() {
  return (
    <span className="inline-flex items-baseline gap-2">
      <span className="font-display text-[28px] leading-none tracking-tight text-white">Libaas</span>
      <span lang="ur" dir="rtl" className="font-urdu text-lg leading-none text-gold">لباس</span>
    </span>
  );
}

const NAV = [
  { to: "/admin", label: "Dashboard", Icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", Icon: ShoppingBag },
  { to: "/admin/products", label: "Products", Icon: Package },
  { to: "/admin/categories", label: "Categories", Icon: Tags },
  { to: "/admin/customers", label: "Customers", Icon: Users },
];

function SideNav({ onNavigate }) {
  const { user, logout } = useAuth();
  return (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="px-6 pb-4 pt-6">
        <Link to="/admin" onClick={onNavigate} aria-label="Libaas admin home" className="text-white">
          <Brand />
        </Link>
        <p className="mt-2 text-sm text-white/70">Admin panel</p>
      </div>

      <nav aria-label="Admin" className="flex-1 space-y-1 px-3 py-4">
        {NAV.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to} to={to} end={end} onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] font-semibold transition-colors",
                isActive ? "bg-white text-ink" : "text-white/80 hover:bg-white/10 hover:text-white"
              )
            }
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-1 border-t border-white/15 px-3 py-4">
        <Link to="/" className="flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] font-semibold text-white/80 hover:bg-white/10 hover:text-white">
          <Store className="h-5 w-5" aria-hidden="true" /> View store
        </Link>
        <button
          type="button" onClick={logout}
          className="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-left text-[15px] font-semibold text-white/80 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-5 w-5" aria-hidden="true" /> Sign out
        </button>
        <p className="truncate px-3 pt-2 text-sm text-white/70">{user?.email}</p>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="min-h-screen bg-mist">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block"><SideNav /></aside>

      <header className="sticky top-0 z-30 flex items-center justify-between bg-ink px-4 py-3 text-white lg:hidden">
        <Link to="/admin" aria-label="Libaas admin home" className="text-white"><Brand /></Link>
        <button
          type="button" onClick={() => setOpen(true)} aria-label="Open admin menu"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md hover:bg-white/10"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">
            <SideNav onNavigate={() => setOpen(false)} />
            <button
              type="button" onClick={() => setOpen(false)} aria-label="Close admin menu"
              className="absolute right-3 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main id="admin-main" className="px-4 py-8 sm:px-8 lg:ml-64 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl"><Outlet /></div>
      </main>
    </div>
  );
}