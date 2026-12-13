"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Boxes, Check, ChevronLeft, ChevronRight, Clock, LayoutGrid, Package, PackageCheck, Quote, RotateCcw,
  ShieldCheck, ShoppingCart, Sparkles, Star, Truck, UserPlus,
} from "lucide-react";
import { useFetch } from "@/lib/useFetch";
import { useCart } from "@/context/CartContext";
import { FALLBACK_IMG, cn, discount, money } from "@/lib/format";
import { CountUp, EASE, Reveal, Stagger, StaggerItem } from "@/components/motion";
import LoopRail from "@/components/store/LoopRail";
import ProductCard, { ProductCardSkeleton } from "@/components/store/ProductCard";

const U = (id, w = 1800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const SLIDES = [
  {
    eyebrow: "The Autumn Edit · 2026",
    title: ["Considered", "goods for", "everyday life."],
    italic: 1,
    body: "Clothing, sound, home and pantry — chosen with care, counted to the last unit, and dispatched within a day.",
    cta: ["/shop", "Shop the collection"],
    alt: ["/shop?category=fashion", "Explore fashion"],
    image: U("1441986300917-64674bd600d8"),
    tone: "Fashion & Store",
  },
  {
    eyebrow: "Sound · Light · Craft",
    title: ["Technology", "with a sense", "of calm."],
    italic: 2,
    body: "Headphones, cameras and laptops that look as good on the desk as they sound and perform.",
    cta: ["/shop?category=electronics", "Shop electronics"],
    alt: ["/shop?featured=true", "See featured"],
    image: U("1484704849700-f032a568e944"),
    tone: "Electronics",
  },
  {
    eyebrow: "Home & Living",
    title: ["Rooms that", "breathe a", "little slower."],
    italic: 1,
    body: "Linen, oak and stoneware for spaces you actually want to spend time in.",
    cta: ["/shop?category=home-living", "Shop home"],
    alt: ["/shop?onSale=true", "View the sale"],
    image: U("1555041469-a586c61ea9bc"),
    tone: "Home & Living",
  },
];

const TABS = [
  { key: "new", label: "New arrivals", query: { sort: "-createdAt", limit: 10 } },
  { key: "featured", label: "Featured", query: { featured: "true", limit: 10 } },
  { key: "sale", label: "On sale", query: { onSale: "true", sort: "price", limit: 10 } },
  { key: "ready", label: "Ready to ship", query: { inStock: "true", sort: "-stock", limit: 10 } },
];

const REVIEWS = [
  { name: "Ritika S.", role: "Store staff · Pune", text: "Placing a multi-item order takes seconds, and the stock is always right — no more promising items that aren’t on the shelf.", product: "Aurora Wireless Headphones" },
  { name: "Daniel F.", role: "Store manager · Bengaluru", text: "The low-stock board is the first thing I open every morning. Restocking went from a spreadsheet chore to two clicks.", product: "Inventory dashboard" },
  { name: "Aisha K.", role: "Store staff · Mumbai", text: "Beautiful to browse, and honest — when something sells out, the cart tells me before I even try to check out.", product: "Linen Lounge Sofa" },
  { name: "Vikas P.", role: "Operations lead · Delhi", text: "Daily revenue by date range is exactly what our finance team asked for. It just works.", product: "Orders & revenue" },
];

const GALLERY = ["1490481651871-ab68de25d43d", "1523275335684-37898b6baf30", "1484101403633-562f891dc89a", "1447933601403-0c6688de566e", "1549298916-b41d501d3772", "1596462502278-27bfdc403348"];

export default function HomePage() {
  const cats = useFetch("/categories");
  const sale = useFetch("/products", { query: { onSale: "true", limit: 40 } });
  const total = useFetch("/products", { query: { limit: 1 } });
  const featured = useFetch("/products", { query: { featured: "true", limit: 3 } });

  const deal = useMemo(() => {
    const items = sale.data?.items?.filter((p) => p.stock > 0) ?? [];
    return items.sort((a, b) => discount(b.price, b.compareAtPrice) - discount(a.price, a.compareAtPrice))[0];
  }, [sale.data]);

  return (
    <>
      <Hero spotlight={featured.data?.items ?? []} />
      <ValueStrip />
      <CategoryCarousel cats={cats.data?.items} loading={cats.loading} />
      <ProductTabs />
      {deal && <DealOfTheWeek product={deal} />}
      <Editorial />
      <Numbers totalProducts={total.data?.pagination?.total ?? 0} totalCategories={cats.data?.items?.length ?? 0} />
      <Reviews />
      <Lookbook />
      <TeamCta />
    </>
  );
}

/* ───────────────────────── Hero slideshow ───────────────────────── */

function Hero({ spotlight }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const DURATION = 6500;
  const slide = SLIDES[idx];
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const radius = useTransform(scrollYProgress, [0, 1], [36, 56]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 120]);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setIdx((i) => (i + 1) % SLIDES.length), DURATION);
    return () => clearTimeout(t);
  }, [idx, paused]);

  const go = (d) => setIdx((i) => (i + d + SLIDES.length) % SLIDES.length);
  const spot = spotlight[idx % Math.max(1, spotlight.length)];

  return (
    <section ref={ref} className="px-3 pt-[118px] sm:px-5 lg:pt-[122px]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <motion.div style={{ scale, borderRadius: radius }} className="relative h-[calc(100svh-136px)] min-h-[600px] origin-top overflow-hidden bg-ink text-canvas">
        {/* Images with Ken Burns */}
        <AnimatePresence initial={false}>
          <motion.div key={idx} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, ease: "easeInOut" }}>
            <motion.img src={slide.image} alt="" className="h-full w-full object-cover" initial={{ scale: 1.15 }} animate={{ scale: 1.02 }} transition={{ duration: DURATION / 1000 + 1.5, ease: "linear" }} />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/45 to-ink/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
        <div className="grain absolute inset-0" />

        <motion.div style={{ y: textY }} className="relative z-10 flex h-full flex-col justify-between px-6 pb-8 pt-10 sm:px-12 sm:pb-10 sm:pt-14 lg:px-16">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.28em] text-canvas/70">
            <AnimatePresence mode="wait">
              <motion.span key={idx} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.5 }} className="flex items-center gap-3">
                <span className="h-px w-10 bg-clay" /> {slide.eyebrow}
              </motion.span>
            </AnimatePresence>
            <span className="hidden sm:block">
              <span className="text-canvas">0{idx + 1}</span> / 0{SLIDES.length}
            </span>
          </div>

          <div className="grid items-end gap-10 lg:grid-cols-[1.4fr_0.6fr]">
            <div>
              <h1 className="font-display text-[clamp(2.9rem,7.2vw,7.4rem)] font-normal leading-[0.92] tracking-[-0.03em]">
                <AnimatePresence mode="wait">
                  <motion.span key={idx} className="block">
                    {slide.title.map((line, i) => (
                      <span key={line} className="block overflow-hidden pb-[0.06em]">
                        <motion.span
                          className={cn("block", i === slide.italic && "italic text-[#e8a27f]")}
                          initial={{ y: "105%" }} animate={{ y: 0 }} exit={{ y: "-105%" }}
                          transition={{ duration: 0.9, ease: EASE, delay: 0.1 + i * 0.08 }}
                        >
                          {line}
                        </motion.span>
                      </span>
                    ))}
                  </motion.span>
                </AnimatePresence>
              </h1>
              <AnimatePresence mode="wait">
                <motion.div key={idx} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.6, delay: 0.45 }}>
                  <p className="mt-6 max-w-lg text-base leading-relaxed text-canvas/75 sm:text-lg">{slide.body}</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link href={slide.cta[0]} className="btn group bg-canvas text-ink hover:bg-clay hover:text-white">
                      {slide.cta[1]} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                    <Link href={slide.alt[0]} className="btn border border-canvas/30 text-canvas backdrop-blur-sm hover:border-canvas hover:bg-canvas/10">
                      {slide.alt[1]}
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Spotlight product card */}
            <AnimatePresence mode="wait">
              {spot && (
                <motion.div key={spot._id} initial={{ opacity: 0, y: 30, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.8, ease: EASE, delay: 0.3 }} className="hidden lg:block">
                  <Link href={`/products/${spot.slug}`} className="group flex items-center gap-4 rounded-3xl border border-canvas/15 bg-canvas/10 p-3 pr-5 backdrop-blur-xl transition hover:bg-canvas/20">
                    <div className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-sand">
                      <img src={spot.images?.[0] || FALLBACK_IMG} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#e8a27f]"><Sparkles className="h-3 w-3" /> In the spotlight</p>
                      <p className="mt-1 truncate font-display text-lg">{spot.name}</p>
                      <p className="text-sm text-canvas/70">{money(spot.price)} · {spot.stock > 0 ? `${spot.stock} in stock` : "Sold out"}</p>
                    </div>
                    <ArrowUpRight className="h-5 w-5 shrink-0 transition-transform group-hover:rotate-45" />
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Controls */}
          <div className="mt-10 flex items-center gap-5">
            <div className="flex flex-1 gap-3">
              {SLIDES.map((s, i) => (
                <button key={s.tone} onClick={() => setIdx(i)} className="group flex-1 text-left" aria-label={`Show slide ${i + 1}: ${s.tone}`}>
                  <span className="relative block h-[2px] overflow-hidden bg-canvas/20">
                    {i === idx && (
                      <motion.span key={`${idx}-${paused}`} className="absolute inset-y-0 left-0 bg-canvas" initial={{ width: paused ? "100%" : "0%" }} animate={{ width: "100%" }} transition={{ duration: paused ? 0 : DURATION / 1000, ease: "linear" }} />
                    )}
                    {i < idx && <span className="absolute inset-0 bg-canvas/60" />}
                  </span>
                  <span className={cn("mt-3 hidden text-xs font-medium transition-colors sm:block", i === idx ? "text-canvas" : "text-canvas/50 group-hover:text-canvas/80")}>{s.tone}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => go(-1)} aria-label="Previous slide" className="grid h-11 w-11 place-items-center rounded-full border border-canvas/25 transition hover:bg-canvas hover:text-ink"><ChevronLeft className="h-4 w-4" /></button>
              <button onClick={() => go(1)} aria-label="Next slide" className="grid h-11 w-11 place-items-center rounded-full border border-canvas/25 transition hover:bg-canvas hover:text-ink"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}

/* ───────────────────────── Value strip / marquee ───────────────────────── */

function ValueStrip() {
  const items = ["Live inventory", "24-hour dispatch", "7-day returns", "Secure ordering", "Curated in Bengaluru", "Free delivery over ₹2,999"];
  return (
    <section className="mt-14 overflow-hidden border-y border-ink/10 py-6">
      <div className="flex w-max animate-[marquee_38s_linear_infinite] gap-14 pr-14 hover:[animation-play-state:paused]">
        {[...items, ...items, ...items].map((t, i) => (
          <span key={i} className="flex items-center gap-14 whitespace-nowrap font-display text-2xl text-ink/80 sm:text-3xl">
            {i % 2 ? <span className="italic text-clay">{t}</span> : t}
            <Star className="h-4 w-4 fill-clay text-clay" />
          </span>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── Categories carousel ───────────────────────── */

function SectionHead({ eyebrow, title, italic, action, className }) {
  return (
    <div className={cn("flex flex-col justify-between gap-6 sm:flex-row sm:items-end", className)}>
      <Reveal>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.02] tracking-tight sm:text-6xl">
          {title} {italic && <span className="italic text-clay">{italic}</span>}
        </h2>
      </Reveal>
      {action && <Reveal delay={0.1}>{action}</Reveal>}
    </div>
  );
}

function CategoryCarousel({ cats, loading }) {
  return (
    <section className="container-full mt-28">
      <SectionHead
        eyebrow="01 — Departments"
        title="Shop by"
        italic="category."
        action={<Link href="/categories" className="btn btn-outline group">All categories <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>}
      />
      <Reveal>
        <LoopRail
          className="mt-12"
          label="categories"
          items={cats}
          loading={loading}
          getKey={(c) => c._id}
          itemClass="w-[70%] sm:w-[40%] lg:w-[23%] 2xl:w-[18.6%]"
          skeleton={<div className="skeleton aspect-[3/4] rounded-[28px]" />}
          renderItem={(c) => (
            <Link href={`/shop?category=${c.slug}`} className="group block">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[28px] bg-sand">
                <img src={c.image || FALLBACK_IMG} alt={c.name} draggable={false} className="h-full w-full object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/5 to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-canvas/90 px-3 py-1 text-[11px] font-bold backdrop-blur">{c.productCount} items</span>
                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 text-canvas">
                  <div className="min-w-0">
                    <p className="font-display text-3xl leading-none">{c.name}</p>
                    <p className="mt-2 line-clamp-1 text-xs text-canvas/70 transition-all duration-500 group-hover:text-canvas">{c.description}</p>
                  </div>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-canvas text-ink transition-all duration-500 group-hover:rotate-[-45deg] group-hover:bg-clay group-hover:text-white"><ArrowRight className="h-4 w-4" /></span>
                </div>
              </div>
            </Link>
          )}
        />
      </Reveal>
    </section>
  );
}

/* ───────────────────────── Product tabs ───────────────────────── */

function ProductTabs() {
  const [tab, setTab] = useState(TABS[0]);
  const { data, loading } = useFetch("/products", { query: tab.query });
  return (
    <section className="container-full mt-32">
      <SectionHead eyebrow="02 — The shelves" title="Fresh on the" italic="shelves." action={<Link href="/shop" className="btn btn-outline group">View all products <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>} />
      <div className="scrollbar-none mt-10 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t)} className={cn("relative shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", tab.key === t.key ? "text-canvas" : "text-ink/60 hover:text-ink")}>
            {tab.key === t.key && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
            <span className="relative">{t.label}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab.key} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: EASE }}>
          <LoopRail
            className="mt-10"
            label="products"
            items={data?.items}
            loading={loading}
            getKey={(p) => p._id}
            itemClass="w-[72%] sm:w-[44%] md:w-[31%] lg:w-[23.5%] 2xl:w-[18.8%]"
            skeleton={<ProductCardSkeleton />}
            renderItem={(p) => <ProductCard product={p} />}
          />
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

/* ───────────────────────── Deal of the week ───────────────────────── */

function useCountdown() {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setDate(now.getDate() + ((7 - now.getDay()) % 7));
      end.setHours(23, 59, 59, 999);
      const ms = Math.max(0, end - now);
      setLeft({ d: Math.floor(ms / 864e5), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60, s: Math.floor(ms / 1e3) % 60 });
    };
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  return left;
}

function DealOfTheWeek({ product }) {
  const left = useCountdown();
  const { add } = useCart();
  const [img, setImg] = useState(0);
  const images = product.images?.length ? product.images : [FALLBACK_IMG];
  const off = discount(product.price, product.compareAtPrice);

  return (
    <section className="inset-full mt-32">
      <div className="grid overflow-hidden rounded-[36px] bg-ink text-canvas lg:grid-cols-2">
        <div className="relative min-h-[420px] overflow-hidden bg-sand lg:min-h-[680px]">
          <AnimatePresence initial={false}>
            <motion.img key={img} src={images[img]} alt={product.name} className="absolute inset-0 h-full w-full object-cover" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: EASE }} />
          </AnimatePresence>
          <span className="absolute left-6 top-6 grid h-24 w-24 rotate-[-12deg] place-items-center rounded-full bg-clay text-center font-display text-2xl leading-none text-white shadow-xl">−{off}%<br /><span className="text-[10px] font-sans font-bold uppercase tracking-widest">off</span></span>
          <div className="absolute bottom-6 left-6 flex gap-2">
            {images.map((src, i) => (
              <button key={src} onClick={() => setImg(i)} aria-label={`Show image ${i + 1}`} className={cn("h-16 w-14 overflow-hidden rounded-xl border-2 transition", i === img ? "border-canvas" : "border-transparent opacity-70 hover:opacity-100")}>
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col justify-center p-8 sm:p-14 xl:px-20">
          <Reveal>
            <p className="eyebrow !text-[#e8a27f]">03 — Deal of the week</p>
            <h2 className="mt-4 font-display text-4xl leading-[1.02] sm:text-6xl">{product.name}</h2>
            <p className="mt-4 max-w-md text-canvas/65">{product.description}</p>
            <div className="mt-6 flex items-baseline gap-3">
              <span className="font-display text-5xl">{money(product.price)}</span>
              <span className="text-lg text-canvas/40 line-through">{money(product.compareAtPrice)}</span>
            </div>
            <div className="mt-8 grid max-w-md grid-cols-4 gap-3">
              {[["Days", left?.d], ["Hours", left?.h], ["Mins", left?.m], ["Secs", left?.s]].map(([l, v]) => (
                <div key={l} className="rounded-2xl border border-canvas/15 bg-canvas/5 py-4 text-center">
                  <span className="block font-display text-3xl tabular-nums">{v == null ? "--" : String(v).padStart(2, "0")}</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-canvas/50">{l}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 max-w-md">
              <div className="flex justify-between text-xs text-canvas/60"><span>Stock remaining</span><span>{product.stock} units</span></div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-canvas/10">
                <motion.div className="h-full rounded-full bg-clay" initial={{ width: 0 }} whileInView={{ width: `${Math.min(100, (product.stock / Math.max(product.stock, 40)) * 100)}%` }} viewport={{ once: true }} transition={{ duration: 1.4, ease: EASE }} />
              </div>
            </div>
            <div className="mt-9 flex flex-wrap gap-3">
              <button onClick={() => add(product, 1)} className="btn btn-clay">Add to cart</button>
              <Link href={`/products/${product.slug}`} className="btn border border-canvas/25 text-canvas hover:bg-canvas hover:text-ink">View details <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Editorial sticky section ───────────────────────── */

const PILLARS = [
  { icon: Boxes, title: "Counted, not guessed", text: "Every order reserves stock atomically. If two people reach for the last unit, only one gets it — and the other is told straight away.", image: U("1553413077-190dd305871c", 1200) },
  { icon: PackageCheck, title: "Packed within a day", text: "Orders move from pending to processing to completed with a full timeline, so everyone knows where things stand.", image: U("1586528116311-ad8dd3c8310d", 1200) },
  { icon: ShieldCheck, title: "Chosen with care", text: "Eight departments, small brands, honest materials. Nothing on the shelves we wouldn’t use ourselves.", image: U("1441984904996-e0b6ba687e04", 1200) },
];

function Editorial() {
  return (
    <section className="container-full mt-32 grid gap-12 lg:grid-cols-[0.8fr_1.2fr] xl:gap-20">
      <div className="lg:sticky lg:top-32 lg:h-fit">
        <Reveal>
          <p className="eyebrow">04 — The MStore way</p>
          <h2 className="mt-3 font-display text-4xl leading-[1.02] tracking-tight sm:text-6xl">A store that <span className="italic text-clay">keeps its word.</span></h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">Classic retail values — know your stock, keep promises, treat people well — run on a modern, real-time inventory system.</p>
          <Link href="/about" className="btn btn-primary group mt-8">Our story <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
        </Reveal>
      </div>
      <div className="space-y-6">
        {PILLARS.map((p, i) => (
          <Reveal key={p.title} delay={i * 0.05}>
            <article className="group grid overflow-hidden rounded-[28px] border border-ink/8 bg-paper transition-shadow duration-500 hover:shadow-[0_30px_60px_-30px_rgba(20,19,17,0.3)] sm:h-[300px] sm:grid-cols-[1fr_1.1fr]">
              <div className="h-56 overflow-hidden sm:h-full">
                <img src={p.image} alt="" className="h-full w-full object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-110" />
              </div>
              <div className="flex flex-col justify-center p-7 sm:p-9">
                <span className="text-xs font-bold text-muted">0{i + 1}</span>
                <span className="mt-4 grid h-12 w-12 place-items-center rounded-2xl bg-clay-soft text-clay transition-transform duration-500 group-hover:rotate-[-8deg]"><p.icon className="h-5 w-5" /></span>
                <h3 className="mt-5 font-display text-2xl sm:text-3xl">{p.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{p.text}</p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── Numbers ───────────────────────── */

function Numbers({ totalProducts, totalCategories }) {
  const stats = [
    [Package, totalProducts, "Products on the shelves", "", "Live stock, counted to the unit"],
    [LayoutGrid, totalCategories, "Curated departments", "", "From audio to pantry"],
    [Truck, 24, "Hour dispatch promise", "h", "Packed within a day"],
    [RotateCcw, 7, "Day easy returns", "d", "On unused items"],
  ];
  return (
    <section className="mt-32 border-y border-ink/10 bg-ink/10">
      <Stagger className="grid grid-cols-2 gap-px lg:grid-cols-4">
        {stats.map(([Icon, v, l, suf, sub]) => (
          <StaggerItem key={l} className="group relative overflow-hidden bg-canvas px-5 py-10 transition-colors duration-500 hover:bg-paper sm:px-8 lg:px-10 lg:py-14">
            <div className="flex items-start justify-between gap-4">
              <p className="font-display text-6xl tracking-tight sm:text-7xl"><CountUp value={v} />{suf && <span className="text-clay">{suf}</span>}</p>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-clay-soft text-clay transition-all duration-500 group-hover:-rotate-6 group-hover:bg-clay group-hover:text-white sm:h-14 sm:w-14">
                <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.6} />
              </span>
            </div>
            <p className="mt-4 text-sm font-semibold">{l}</p>
            <p className="mt-1 text-xs text-muted">{sub}</p>
            <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-clay transition-transform duration-700 ease-out-expo group-hover:scale-x-100" />
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ───────────────────────── Reviews ───────────────────────── */

function Reviews() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setI((x) => (x + 1) % REVIEWS.length), 6000);
    return () => clearTimeout(t);
  }, [i]);
  const r = REVIEWS[i];
  return (
    <section className="mt-32 bg-paper py-24">
      <div className="container-full grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center xl:gap-24">
        <Reveal>
          <p className="eyebrow">05 — Kind words</p>
          <h2 className="mt-3 font-display text-4xl leading-[1.02] sm:text-6xl">Loved by the people <span className="italic text-clay">behind the counter.</span></h2>
          <div className="mt-8 flex items-center gap-4">
            <div className="flex">{Array.from({ length: 5 }).map((_, k) => <Star key={k} className="h-5 w-5 fill-clay text-clay" />)}</div>
            <span className="text-sm text-muted">4.9 average from store teams</span>
          </div>
        </Reveal>
        <div className="relative">
          <Quote className="absolute -left-2 -top-6 h-20 w-20 text-clay/15" />
          <AnimatePresence mode="wait">
            <motion.figure key={i} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.6, ease: EASE }} className="relative">
              <blockquote className="font-display text-2xl leading-snug sm:text-4xl">“{r.text}”</blockquote>
              <figcaption className="mt-8 flex items-center gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-ink font-bold text-canvas">{r.name[0]}</span>
                <span><span className="block font-semibold">{r.name}</span><span className="text-sm text-muted">{r.role} · on {r.product}</span></span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
          <div className="mt-10 flex gap-2">
            {REVIEWS.map((x, k) => (
              <button key={x.name} onClick={() => setI(k)} aria-label={`Show review ${k + 1}`} className={cn("h-1.5 rounded-full transition-all duration-500", k === i ? "w-10 bg-ink" : "w-4 bg-ink/20 hover:bg-ink/40")} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Lookbook gallery ───────────────────────── */

function Lookbook() {
  return (
    <section className="mt-32">
      <SectionHead className="container-full" eyebrow="06 — Lookbook" title="Seen around" italic="the studio." action={<Link href="/shop" className="link-underline text-sm font-semibold">Shop the looks</Link>} />
      <Stagger className="inset-full mt-12 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6" stagger={0.06}>
        {GALLERY.map((id, i) => (
          <StaggerItem key={id} className={cn(i % 2 ? "lg:mt-12" : "")}>
            <Link href="/shop" className="group relative block aspect-[3/4] overflow-hidden rounded-[22px] bg-sand">
              <img src={U(id, 700)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[1.2s] ease-out-expo group-hover:scale-110" />
              <span className="absolute inset-0 grid place-items-center bg-ink/0 transition-colors duration-500 group-hover:bg-ink/35">
                <span className="grid h-12 w-12 scale-50 place-items-center rounded-full bg-canvas text-ink opacity-0 transition-all duration-500 group-hover:scale-100 group-hover:opacity-100"><ArrowUpRight className="h-5 w-5" /></span>
              </span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ───────────────────────── Team CTA ───────────────────────── */

const STEPS = [
  [UserPlus, "Request access", "Sign up with your work email in under a minute."],
  [BadgeCheck, "Get approved", "An admin reviews your request and activates the account."],
  [ShoppingCart, "Order live stock", "Multi-product orders, reserved the moment you place them."],
];

function TeamCta() {
  return (
    <section className="inset-full mt-32">
      <Reveal>
        <div className="grid overflow-hidden rounded-[36px] bg-ink text-canvas lg:grid-cols-[1.25fr_0.75fr]">
          <div className="relative p-8 sm:p-14 xl:p-20">
            <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-clay/20 blur-3xl" />
            <p className="relative flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.28em] text-[#e8a27f]"><span className="h-px w-8 bg-clay" /> For store teams</p>
            <h2 className="relative mt-5 max-w-2xl font-display text-4xl leading-[1.02] tracking-tight sm:text-6xl">
              Order for your store <span className="italic text-[#e8a27f]">in a few clicks.</span>
            </h2>
            <p className="relative mt-5 max-w-xl text-canvas/65">Request a staff account, get approved by an admin, and place multi-product orders against live stock — with a full history of every order you’ve made.</p>

            <ol className="relative mt-10 grid gap-3 sm:grid-cols-3">
              {STEPS.map(([Icon, t, d], i) => (
                <li key={t} className="group rounded-2xl border border-canvas/10 bg-white/[0.04] p-5 transition-all duration-500 hover:-translate-y-1 hover:border-clay/60 hover:bg-white/[0.07]">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-clay text-white transition-transform duration-500 group-hover:-rotate-6"><Icon className="h-5 w-5" strokeWidth={1.8} /></span>
                    <span className="font-display text-3xl text-canvas/15">0{i + 1}</span>
                  </div>
                  <p className="mt-5 font-semibold">{t}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-canvas/55">{d}</p>
                </li>
              ))}
            </ol>

            <div className="relative mt-10 flex flex-wrap items-center gap-3">
              <Link href="/register" className="btn btn-clay group !px-7 !py-3.5">Request staff access <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
              <Link href="/login" className="btn border border-canvas/20 !px-7 !py-3.5 text-canvas hover:border-canvas hover:bg-canvas hover:text-ink">Sign in</Link>
              <span className="ml-1 flex items-center gap-2 text-xs text-canvas/50"><ShieldCheck className="h-4 w-4 text-[#e8a27f]" /> Role-based access · approval required</span>
            </div>
          </div>

          <div className="relative min-h-[420px] overflow-hidden">
            <img src={U("1441986300917-64674bd600d8", 1200)} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[2s] ease-out-expo hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-ink/30 lg:bg-gradient-to-r lg:from-ink lg:via-ink/20 lg:to-transparent" />

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE, delay: 0.2 }}
              className="absolute right-5 top-5 flex items-center gap-2 rounded-full bg-canvas px-4 py-2 text-xs font-semibold text-ink shadow-xl sm:right-8 sm:top-8">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-moss text-white"><Check className="h-3 w-3" /></span> Stock reserved
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE, delay: 0.35 }}
              className="absolute inset-x-5 bottom-5 rounded-3xl border border-white/15 bg-ink/60 p-5 backdrop-blur-xl sm:inset-x-8 sm:bottom-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-canvas/50">Order</p>
                  <p className="font-display text-xl">MS-24018</p>
                </div>
                <span className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-300">Completed</span>
              </div>
              <div className="mt-4 flex items-center gap-2">
                {["Pending", "Processing", "Completed"].map((s, i) => (
                  <div key={s} className="flex flex-1 items-center gap-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-clay text-white"><Check className="h-3.5 w-3.5" /></span>
                    <span className="text-[11px] text-canvas/70">{s}</span>
                    {i < 2 && <span className="h-px flex-1 bg-clay/60" />}
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-sm">
                <span className="flex items-center gap-2 text-canvas/70"><Clock className="h-4 w-4" /> 3 items · dispatched in 18h</span>
                <span className="font-semibold">₹12,497</span>
              </div>
            </motion.div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
