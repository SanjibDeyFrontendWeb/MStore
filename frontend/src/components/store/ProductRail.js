"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import ProductCard, { ProductCardSkeleton } from "./ProductCard";
import { cn } from "@/lib/format";

/** Horizontal, scroll-snapped product carousel with arrow controls and a progress bar. */
export default function ProductRail({ products, loading, className, itemClass = "w-[72%] sm:w-[44%] md:w-[31%] lg:w-[23.5%] 2xl:w-[18.8%]" }) {
  const ref = useRef(null);
  const [state, setState] = useState({ start: true, end: false, progress: 0 });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setState({ start: el.scrollLeft < 8, end: el.scrollLeft > max - 8, progress: max > 0 ? el.scrollLeft / max : 1 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => { el.removeEventListener("scroll", measure); window.removeEventListener("resize", measure); };
  }, [measure, products, loading]);

  const go = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div className={className}>
      <div ref={ref} className="scrollbar-none -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-10 lg:scroll-px-10 lg:px-10">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <div key={i} className={cn("shrink-0 snap-start", itemClass)}><ProductCardSkeleton /></div>)
          : products?.map((p) => <div key={p._id} className={cn("shrink-0 snap-start", itemClass)}><ProductCard product={p} /></div>)}
      </div>
      <div className="mt-8 flex items-center gap-6">
        <div className="relative h-px flex-1 bg-ink/10">
          <div className="absolute inset-y-0 left-0 bg-ink transition-[width] duration-300" style={{ width: `${Math.max(8, state.progress * 100)}%` }} />
        </div>
        <div className="flex gap-2">
          <RailButton onClick={() => go(-1)} disabled={state.start} label="Previous"><ArrowLeft className="h-4 w-4" /></RailButton>
          <RailButton onClick={() => go(1)} disabled={state.end} label="Next"><ArrowRight className="h-4 w-4" /></RailButton>
        </div>
      </div>
    </div>
  );
}

function RailButton({ onClick, disabled, label, children }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} className="grid h-12 w-12 place-items-center rounded-full border border-ink/15 transition-all duration-300 hover:border-ink hover:bg-ink hover:text-canvas disabled:pointer-events-none disabled:opacity-30">
      {children}
    </button>
  );
}
