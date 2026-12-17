import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown, LayoutDashboard, LogOut, Menu, Package, Search, ShoppingBag, UserRound, X,
} from "lucide-react";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/utils";
import { DEPARTMENTS } from "@/lib/format";

const NAV = [
  ...DEPARTMENTS.map((d) => ({ label: d.label, to: `/shop?department=${d.key}`, match: `department=${d.key}` })),
  { label: "Sale", to: "/shop?on_sale=true", match: "on_sale=true", sale: true },
];

function SearchBox({ onDone, className, id = "site-search", autoFocus = false }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : "/shop");
    setQ("");
    onDone?.();
  };
  return (
    <form onSubmit={submit} role="search" className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">Search products</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        id={id}
        autoFocus={autoFocus}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search kurtas, jeans, earrings"
        className="h-10 w-full rounded-full border border-line bg-mist pl-9 pr-4 text-sm text-ink placeholder:text-muted focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose/30"
      />
    </form>
  );
}

function AccountMenu() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!user) {
    return (
      <Link
        to="/login"
        className="hidden h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold text-ink hover:bg-mist sm:inline-flex"
      >
        <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
        Sign in
      </Link>
    );
  }

  const go = (to) => { setOpen(false); navigate(to); };
  const item = "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-ink hover:bg-mist";

  return (
    <div ref={ref} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-10 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm font-semibold text-ink hover:bg-mist"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-[100px] truncate">{user.name.split(" ")[0]}</span>
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 w-56 overflow-hidden rounded-md border border-line bg-white py-1 shadow-lg">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          {isAdmin && (
            <button role="menuitem" className={item} onClick={() => go("/admin")}>
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Admin panel
            </button>
          )}
          <button role="menuitem" className={item} onClick={() => go("/orders")}>
            <Package className="h-4 w-4" aria-hidden="true" /> My orders
          </button>
          <button role="menuitem" className={item} onClick={() => go("/profile")}>
            <UserRound className="h-4 w-4" aria-hidden="true" /> My profile
          </button>
          <button
            role="menuitem"
            className={cn(item, "border-t border-line")}
            onClick={() => { setOpen(false); logout(); navigate("/"); }}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { count } = useCart();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchButtonRef = useRef(null);

  // Close the mobile menu and search bar when the page changes
  useEffect(() => { setMobileOpen(false); setSearchOpen(false); }, [location.pathname, location.search]);

  // Escape closes the search bar and puts focus back on the search button
  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        searchButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  const isActive = (match) => location.pathname === "/shop" && location.search.includes(match);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <AnnouncementBar />

      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => { setSearchOpen(false); setMobileOpen((o) => !o); }}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className="-ml-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md hover:bg-mist lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <Logo />

        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 lg:flex">
          {NAV.map((l) => (
            <Link
              key={l.label}
              to={l.to}
              aria-current={isActive(l.match) ? "page" : undefined}
              className={cn(
                "relative px-3 py-2 text-[15px] font-semibold transition-colors hover:text-rose",
                l.sale ? "text-rose" : "text-ink",
                isActive(l.match) && "after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:bg-rose"
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <SearchBox className="hidden w-64 xl:block" id="site-search" />
          <button
            ref={searchButtonRef}
            type="button"
            onClick={() => { setMobileOpen(false); setSearchOpen((o) => !o); }}
            aria-label="Search products"
            aria-expanded={searchOpen}
            aria-controls="search-panel"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md hover:bg-mist xl:hidden"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
          <AccountMenu />
          <Link
            to="/cart"
            aria-label={`Shopping Cart, ${count} ${count === 1 ? "item" : "items"}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-md hover:bg-mist"
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {searchOpen && (
        <div id="search-panel" role="search" className="absolute inset-x-0 top-full border-b border-line bg-white shadow-md xl:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">
            <SearchBox id="overlay-search" autoFocus className="flex-1" onDone={() => setSearchOpen(false)} />
            <button
              type="button"
              onClick={() => { setSearchOpen(false); searchButtonRef.current?.focus(); }}
              aria-label="Close search"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-mist"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {mobileOpen && (
        <div className="border-t border-line bg-white px-4 pb-5 pt-4 lg:hidden">
          <SearchBox id="menu-search" onDone={() => setMobileOpen(false)} />
          <nav aria-label="Mobile" className="mt-3 flex flex-col">
            {NAV.map((l) => (
              <Link
                key={l.label}
                to={l.to}
                className={cn(
                  "border-b border-line py-3.5 text-base font-semibold",
                  l.sale ? "text-rose" : "text-ink"
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-wrap gap-2">
            {user ? (
              <>
                {isAdmin && <Button as={Link} to="/admin" variant="subtle" size="sm">Admin panel</Button>}
                <Button as={Link} to="/orders" variant="subtle" size="sm">My orders</Button>
                <Button as={Link} to="/profile" variant="subtle" size="sm">My profile</Button>
                <Button variant="outline" size="sm" onClick={logout}>Sign out</Button>
              </>
            ) : (
              <>
                <Button as={Link} to="/login" variant="dark" size="sm">Sign in</Button>
                <Button as={Link} to="/register" variant="outline" size="sm">Create account</Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
