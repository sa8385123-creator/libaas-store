import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { imageUrl } from "@/lib/api";
import { discountPercent, formatPrice } from "@/lib/format";

/** A real photo URL, or null when the product only has a placeholder / no image. */
const realImage = (url) => (url && !url.includes("placehold.co") ? imageUrl(url) : null);

export function ProductCard({ product, isNew = false }) {
  const onSale = product.sale_price !== null;
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= 5;
  const off = discountPercent(product.price, product.sale_price);

  // The API currently sends one image (image_url). If it later sends an `images` list,
  // the second photo is shown when the card is hovered.
  const gallery = product.images?.length ? product.images : [product.image_url];
  const hoverImage = realImage(gallery[1]);

  return (
    <Link to={`/product/${product.id}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-mist">
        <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]">
          <ProductImage src={gallery[0]} name={product.name} department={product.department} />
        </div>
        {hoverImage && (
          <img
            src={hoverImage}
            alt=""
            loading="lazy"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
          />
        )}

        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {isNew && (
            <span className="rounded-sm bg-ink px-2 py-1 text-xs font-bold text-white">New</span>
          )}
          {onSale && !soldOut && (
            <span className="rounded-sm bg-rose px-2 py-1 text-xs font-bold text-white">{off}% off</span>
          )}
          {lowStock && (
            <span className="rounded-sm bg-gold px-2 py-1 text-xs font-bold text-ink">
              Only {product.stock} left
            </span>
          )}
        </div>

        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <span className="rounded-sm bg-ink px-3 py-1.5 text-sm font-semibold text-white">Sold out</span>
          </div>
        )}
      </div>

      <div className="mt-3 space-y-1">
        <h3 className="font-sans text-[15px] font-semibold leading-snug text-ink group-hover:text-rose">
          {product.name}
        </h3>
        <p className="text-sm text-muted">{product.category_name}</p>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pt-0.5">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="whitespace-nowrap text-[15px] font-bold text-ink">{formatPrice(product.final_price)}</span>
            {onSale && (
              <span className="whitespace-nowrap text-sm text-muted line-through">{formatPrice(product.price)}</span>
            )}
          </p>
          {product.review_count > 0 && (
            <p className="flex items-center gap-1 text-sm text-muted" aria-label={`Rated ${product.avg_rating} out of 5`}>
              <Star className="h-3.5 w-3.5 fill-gold text-gold" aria-hidden="true" />
              {product.avg_rating.toFixed(1)}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[3/4] w-full" />
      <Skeleton className="mt-3 h-4 w-3/4" />
      <Skeleton className="mt-2 h-3.5 w-1/3" />
      <Skeleton className="mt-2 h-4 w-1/2" />
    </div>
  );
}
