export function formatPrice(value) {
  const n = Number(value) || 0;
  return "Rs. " + Math.round(n).toLocaleString("en-US");
}

export function discountPercent(price, salePrice) {
  if (!salePrice || salePrice >= price) return 0;
  return Math.round(((price - salePrice) / price) * 100);
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });
}

export const DEPARTMENTS = [
  { key: "men", label: "Men" },
  { key: "women", label: "Women" },
  { key: "children", label: "Children" },
  { key: "jewellery", label: "Jewellery" },
];

export const departmentLabel = (key) =>
  DEPARTMENTS.find((d) => d.key === key)?.label ?? key;
