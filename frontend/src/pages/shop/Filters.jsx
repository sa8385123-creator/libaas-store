import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { DEPARTMENTS } from "@/lib/format";
import { cn } from "@/lib/utils";

function Group({ title, children }) {
  return (
    <div role="group" aria-label={title} className="border-b border-line py-5 first:pt-0 last:border-b-0">
      <p className="mb-3 font-sans text-sm font-bold text-ink">{title}</p>
      {children}
    </div>
  );
}

/** A row that looks like a radio button list item. */
function Choice({ checked, onChange, children, name }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-[15px] text-ink">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 cursor-pointer accent-rose"
      />
      <span className={cn(checked && "font-semibold")}>{children}</span>
    </label>
  );
}

/**
 * All the shop filters. `values` comes from the page address, `onChange` takes an object
 * of changes (for example { department: "men", category_id: "" }).
 */
export function Filters({ values, categories, onChange, onClear, hasFilters, idPrefix = "f" }) {
  // Price boxes are applied together, so typing does not reload the list on every key.
  const [price, setPrice] = useState({ min: values.min_price, max: values.max_price });
  useEffect(() => {
    setPrice({ min: values.min_price, max: values.max_price });
  }, [values.min_price, values.max_price]);

  const priceError =
    price.min && price.max && Number(price.min) > Number(price.max) ? "Minimum is higher than maximum" : "";

  const applyPrice = (e) => {
    e.preventDefault();
    if (priceError) return;
    onChange({ min_price: price.min, max_price: price.max });
  };

  return (
    <div>
      <Group title="Category">
        <Choice name={`${idPrefix}-dept`} checked={!values.department} onChange={() => onChange({ department: "", category_id: "" })}>
          All
        </Choice>
        {DEPARTMENTS.map((d) => (
          <Choice
            key={d.key}
            name={`${idPrefix}-dept`}
            checked={values.department === d.key}
            onChange={() => onChange({ department: d.key, category_id: "" })}
          >
            {d.label}
          </Choice>
        ))}
      </Group>

      {categories.length > 0 && (
        <Group title="Category">
          <Choice name={`${idPrefix}-cat`} checked={!values.category_id} onChange={() => onChange({ category_id: "" })}>
            All categories
          </Choice>
          {categories.map((c) => (
            <Choice
              key={c.id}
              name={`${idPrefix}-cat`}
              checked={values.category_id === String(c.id)}
              onChange={() => onChange({ category_id: String(c.id) })}
            >
              {c.name}
            </Choice>
          ))}
        </Group>
      )}

      <Group title="Price (Rs.)">
        <form onSubmit={applyPrice} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="number" inputMode="numeric" min="0" placeholder="Min"
              aria-label="Minimum price"
              value={price.min}
              onChange={(e) => setPrice((p) => ({ ...p, min: e.target.value }))}
              className="h-10 w-full min-w-0 rounded-md border border-line bg-white px-3 text-[15px] text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-rose/30"
            />
            <span className="text-muted" aria-hidden="true">to</span>
            <input
              type="number" inputMode="numeric" min="0" placeholder="Max"
              aria-label="Maximum price"
              value={price.max}
              onChange={(e) => setPrice((p) => ({ ...p, max: e.target.value }))}
              className="h-10 w-full min-w-0 rounded-md border border-line bg-white px-3 text-[15px] text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-rose/30"
            />
          </div>
          {priceError && <p className="text-sm text-rose">{priceError}</p>}
          <Button type="submit" size="sm" variant="subtle" className="w-full">Apply price</Button>
        </form>
      </Group>

      <Group title="Offers">
        <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-[15px] text-ink">
          <input
            type="checkbox"
            checked={values.on_sale}
            onChange={(e) => onChange({ on_sale: e.target.checked ? "true" : "" })}
            className="h-4 w-4 cursor-pointer accent-rose"
          />
          On sale only
        </label>
      </Group>

      {hasFilters && (
        <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={onClear}>
          Clear all filters
        </Button>
      )}
    </div>
  );
}