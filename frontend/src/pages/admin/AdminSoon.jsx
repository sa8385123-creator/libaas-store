import { useLocation } from "react-router-dom";
import { Construction } from "lucide-react";

const TITLES = { orders: "Orders", products: "Products", categories: "Categories", customers: "Customers" };

export default function AdminSoon() {
  const { pathname } = useLocation();
  const title = TITLES[pathname.split("/")[2]] || "This page";
  return (
    <div className="rounded-lg border border-line bg-white px-6 py-20 text-center">
      <Construction className="mx-auto h-10 w-10 text-muted" aria-hidden="true" />
      <h1 className="mt-4 text-3xl text-ink">{title} is coming next</h1>
      <p className="mt-2 text-muted">We will build this page in the next admin step.</p>
    </div>
  );
}