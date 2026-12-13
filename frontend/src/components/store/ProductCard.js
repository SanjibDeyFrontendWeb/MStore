"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { FALLBACK_IMG, discount, money } from "@/lib/format";
import { Skeleton } from "@/components/ui";

export default function ProductCard({ product }) {
  const { add } = useCart();
  const off = discount(product.price, product.compareAtPrice);
  const soldOut = product.stock <= 0;
  const low = !soldOut && product.stock <= product.lowStockThreshold;
  const [img1, img2] = product.images?.length ? product.images : [FALLBACK_IMG];

  return (
    <article className="group relative">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-sand">
          <img
            src={img1}
            alt={product.name}
            loading="lazy"
            onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
            className={`h-full w-full object-cover transition-all duration-[1.2s] ease-out-expo group-hover:scale-[1.06] ${img2 ? "group-hover:opacity-0" : ""} ${soldOut ? "grayscale-[60%]" : ""}`}
          />
          {img2 && (
            <img src={img2} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0 transition-all duration-[1.2s] ease-out-expo group-hover:scale-100 group-hover:opacity-100" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/25 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {off > 0 && !soldOut && <span className="rounded-full bg-clay px-2.5 py-1 text-[10px] font-bold text-white">−{off}%</span>}
            {product.isFeatured && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur">Featured</span>}
          </div>
          {soldOut && (
            <span className="absolute inset-x-3 top-1/2 -translate-y-1/2 rounded-full bg-ink/85 py-2 text-center text-xs font-bold uppercase tracking-[0.2em] text-canvas backdrop-blur">Sold out</span>
          )}
          {low && (
            <span className="absolute right-3 top-3 rounded-full bg-amber-400/95 px-2.5 py-1 text-[10px] font-bold text-ink">Only {product.stock} left</span>
          )}
        </div>
      </Link>

      {!soldOut && (
        <button
          onClick={() => add(product, 1)}
          className="absolute bottom-[92px] right-3 flex h-11 translate-y-3 items-center gap-2 overflow-hidden rounded-full bg-ink pl-3.5 pr-4 text-xs font-semibold text-canvas opacity-0 shadow-lg transition-all duration-500 ease-out-expo hover:bg-clay group-hover:translate-y-0 group-hover:opacity-100 max-md:translate-y-0 max-md:opacity-100 max-md:px-3"
          aria-label={`Add ${product.name} to cart`}
        >
          <Plus className="h-4 w-4" /> <span className="max-md:hidden">Add to cart</span>
        </button>
      )}

      <div className="mt-4 flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{product.brand || product.category?.name}</p>
          <Link href={`/products/${product.slug}`} className="mt-1 block truncate text-[15px] font-semibold leading-snug transition-colors group-hover:text-clay">
            {product.name}
          </Link>
          <p className="mt-0.5 text-xs text-muted">{product.category?.name}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[15px] font-bold">{money(product.price)}</p>
          {off > 0 && <p className="text-xs text-muted line-through">{money(product.compareAtPrice)}</p>}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[4/5] !rounded-[22px]" />
      <Skeleton className="mt-4 h-3 w-1/3" />
      <Skeleton className="mt-2 h-4 w-2/3" />
    </div>
  );
}
