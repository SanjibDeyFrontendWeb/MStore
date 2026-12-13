"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useDebounced, useFetch } from "@/lib/useFetch";
import ProductCard, { ProductCardSkeleton } from "@/components/store/ProductCard";
import { EmptyState, ErrorState, Pagination } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/format";

const HERO = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1800&q=70`;
const SHOP_HERO = { all: HERO("1441986300917-64674bd600d8"), sale: HERO("1441984904996-e0b6ba687e04"), featured: HERO("1586528116311-ad8dd3c8310d") };

const SORTS = [
  ["-createdAt", "Newest"],
  ["price", "Price: low to high"],
  ["-price", "Price: high to low"],
  ["name", "Name A–Z"],
  ["-stock", "Most in stock"],
];

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Shop />
    </Suspense>
  );
}

function Shop() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = {
    search: params.get("search") || "",
    category: params.get("category") || "",
    sort: params.get("sort") || "-createdAt",
    page: Number(params.get("page")) || 1,
    minPrice: params.get("minPrice") || "",
    maxPrice: params.get("maxPrice") || "",
    inStock: params.get("inStock") || "",
    featured: params.get("featured") || "",
    onSale: params.get("onSale") || "",
  };

  const [searchText, setSearchText] = useState(q.search);
  const debounced = useDebounced(searchText);

  const setParams = (patch, resetPage = true) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v === "" || v == null ? next.delete(k) : next.set(k, String(v))));
    if (resetPage && !("page" in patch)) next.delete("page");
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };

  // keep the box in sync when the search changes from elsewhere (navbar search, links)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSearchText(q.search); }, [q.search]);

  useEffect(() => {
    if (debounced !== q.search) setParams({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, loading, error, reload } = useFetch("/products", { query: { ...q, limit: 12 } });
  const cats = useFetch("/categories");
  const activeCat = cats.data?.items?.find((c) => c.slug === q.category);
  const heroImage = activeCat?.image || (q.onSale ? SHOP_HERO.sale : q.featured ? SHOP_HERO.featured : SHOP_HERO.all);
  const activeFilters = [q.category, q.minPrice, q.maxPrice, q.inStock, q.featured, q.onSale, q.search].filter(Boolean).length;

  const filters = (
    <div className="space-y-9">
      <div>
        <p className="eyebrow mb-4">Category</p>
        <ul className="space-y-1">
          <FilterItem active={!q.category} onClick={() => setParams({ category: "" })}>All products</FilterItem>
          {cats.data?.items?.map((c) => (
            <FilterItem key={c._id} active={q.category === c.slug} onClick={() => setParams({ category: c.slug })} count={c.productCount}>{c.name}</FilterItem>
          ))}
        </ul>
      </div>
      <div>
        <p className="eyebrow mb-4">Price (₹)</p>
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setParams({ minPrice: f.get("min"), maxPrice: f.get("max") }); }}>
          <input name="min" type="number" min="0" defaultValue={q.minPrice} placeholder="Min" className="field !py-2.5" />
          <span className="text-muted">–</span>
          <input name="max" type="number" min="0" defaultValue={q.maxPrice} placeholder="Max" className="field !py-2.5" />
          <button className="btn-primary btn-sm !px-3">Go</button>
        </form>
      </div>
      <div>
        <p className="eyebrow mb-4">Availability</p>
        <Toggle checked={q.inStock === "true"} onChange={(v) => setParams({ inStock: v ? "true" : "" })} label="In stock only" />
        <Toggle checked={q.featured === "true"} onChange={(v) => setParams({ featured: v ? "true" : "" })} label="Featured only" />
        <Toggle checked={q.onSale === "true"} onChange={(v) => setParams({ onSale: v ? "true" : "" })} label="On sale only" />
      </div>
      {activeFilters > 0 && (
        <button onClick={() => { setSearchText(""); router.push(pathname); }} className="text-sm font-semibold text-clay link-underline">Clear all filters</button>
      )}
    </div>
  );

  return (
    <div className="pt-36 sm:pt-40">
      <section className="container-full">
        <div className="relative">
          {/* Faded hero image on the right; blends into the canvas so the heading stays crisp */}
          <div aria-hidden className="pointer-events-none absolute -bottom-10 -right-5 -top-40 w-full overflow-hidden sm:-right-8 sm:-top-44 md:w-[68%] lg:-right-10">
            <div className="h-full w-full opacity-[0.12] sm:opacity-[0.22] [mask-image:linear-gradient(to_right,transparent_10%,black_75%)] md:[mask-image:linear-gradient(to_right,transparent_0%,black_45%)]">
              <motion.img
                key={heroImage}
                src={heroImage}
                alt=""
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                className="h-full w-full object-cover grayscale-[30%]"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-canvas via-transparent to-canvas/40" />
          </div>
        <Reveal className="relative">
          <p className="eyebrow">The catalogue</p>
          <h1 className="mt-3 font-display text-6xl leading-none sm:text-8xl">
            {activeCat ? activeCat.name : q.onSale ? <>On <span className="italic text-clay">sale</span></> : q.featured ? <>Featured <span className="italic text-clay">picks</span></> : <>Shop <span className="italic text-clay">all</span></>}
          </h1>
          <p className="mt-4 max-w-xl text-muted">{activeCat?.description || "Search, filter and sort every product in the store. Stock levels are live."}</p>
        </Reveal>
        </div>

        <div className="sticky top-16 z-30 transition-[top] duration-500 [html[data-nav-hidden=true]_&]:top-0 -mx-5 mt-10 border-y border-ink/8 bg-canvas/85 px-5 py-3 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search by name, brand or SKU…" className="field !rounded-full !py-2.5 pl-11" />
              {searchText && <button onClick={() => setSearchText("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label="Clear search"><X className="h-4 w-4" /></button>}
            </div>
            <button onClick={() => setFiltersOpen(true)} className="btn-outline btn-sm lg:hidden">
              <SlidersHorizontal className="h-4 w-4" /> Filters {activeFilters > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-clay text-[10px] text-white">{activeFilters}</span>}
            </button>
            <select value={q.sort} onChange={(e) => setParams({ sort: e.target.value })} className="field !w-auto !rounded-full !py-2.5 text-sm font-medium">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <p className="hidden text-sm text-muted sm:block">{data?.pagination?.total ?? "…"} results</p>
          </div>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-[230px_1fr]">
          <aside className="hidden lg:block"><div className="sticky top-40">{filters}</div></aside>

          <div>
            {error ? (
              <ErrorState message={error.message} onRetry={reload} />
            ) : !loading && data?.items?.length === 0 ? (
              <EmptyState title="No products found" text="Try a different search term or remove a filter." action={<button onClick={() => { setSearchText(""); router.push(pathname); }} className="btn-primary">Reset filters</button>} />
            ) : (
              <motion.div layout className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3 2xl:grid-cols-4">
                {(loading ? Array.from({ length: 9 }) : data.items).map((p, i) => (
                  <motion.div key={p?._id ?? `s${i}`} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (i % 9) * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
                    {p ? <ProductCard product={p} /> : <ProductCardSkeleton />}
                  </motion.div>
                ))}
              </motion.div>
            )}
            <Pagination className="mt-14 border-t border-ink/8 pt-8" pagination={data?.pagination} onChange={(page) => { setParams({ page }, false); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
          </div>
        </div>
      </section>

      <AnimatePresence>
        {filtersOpen && (
          <div className="fixed inset-0 z-[75] lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFiltersOpen(false)} />
            <motion.div className="absolute inset-y-0 left-0 w-[85%] max-w-sm overflow-y-auto bg-canvas p-6" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }}>
              <div className="mb-8 flex items-center justify-between">
                <h2 className="font-display text-3xl">Filters</h2>
                <button onClick={() => setFiltersOpen(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/6" aria-label="Close filters"><X className="h-5 w-5" /></button>
              </div>
              {filters}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterItem({ active, onClick, children, count }) {
  return (
    <li>
      <button onClick={onClick} className={cn("group flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition", active ? "bg-ink text-canvas" : "text-ink/75 hover:bg-ink/5 hover:text-ink")}>
        <span className="transition-transform duration-300 group-hover:translate-x-1">{children}</span>
        {count !== undefined && <span className={cn("text-xs", active ? "text-canvas/60" : "text-muted")}>{count}</span>}
      </button>
    </li>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex cursor-pointer items-center justify-between py-2 text-sm">
      {label}
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("relative h-6 w-11 rounded-full transition-colors", checked ? "bg-clay" : "bg-ink/15")}>
        <motion.span layout className={cn("absolute top-1 h-4 w-4 rounded-full bg-white shadow", checked ? "right-1" : "left-1")} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      </button>
    </label>
  );
}
