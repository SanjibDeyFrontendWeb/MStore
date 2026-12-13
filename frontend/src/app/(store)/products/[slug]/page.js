"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Check, ChevronLeft, ChevronRight, Clock, Expand, Flame, Headphones, HelpCircle, Lock, Mail, MapPin, Minus,
  Pencil, Phone, Plus, RotateCcw, Share2, ShieldCheck, ShoppingBag, Sparkles, Truck, X, Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useFetch } from "@/lib/useFetch";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Qty } from "@/components/store/CartDrawer";
import ProductRail from "@/components/store/ProductRail";
import { EmptyState, Skeleton } from "@/components/ui";
import { EASE, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { FALLBACK_IMG, cn, discount, money } from "@/lib/format";

const RECENT_KEY = "mstore_recent";

export default function ProductPage() {
  const { slug } = useParams();
  const { data, loading, error } = useFetch(`/products/${slug}`);

  if (loading) return <ProductSkeleton />;
  if (error) {
    return (
      <div className="container-full pt-44">
        <EmptyState title="Product not found" text={error.message} action={<Link href="/shop" className="btn btn-primary">Back to shop</Link>} />
      </div>
    );
  }
  return <ProductView key={data.product._id} product={data.product} related={data.related} />;
}

const PROMISES = [
  [Truck, "Free delivery", "On orders over ₹2,999"],
  [RotateCcw, "7-day returns", "Unused items, no fuss"],
  [Lock, "Secure checkout", "Stock & price verified by server"],
  [BadgeCheck, "Genuine products", "Sourced from the brand"],
];

const METRO = ["11", "40", "56", "60", "70", "50", "41", "38"];

function ProductView({ product, related }) {
  const router = useRouter();
  const { add, items, setOpen } = useCart();
  const { isAdmin } = useAuth();
  const [qty, setQty] = useState(1);
  const [recent, setRecent] = useState([]);
  const [tab, setTab] = useState("description");
  const [pin, setPin] = useState("");
  const [pinResult, setPinResult] = useState(null);
  const buyRef = useRef(null);
  const buyVisible = useInView(buyRef, { margin: "-80px 0px 0px 0px" });

  const images = product.images?.length ? product.images : [FALLBACK_IMG];
  const off = discount(product.price, product.compareAtPrice);
  const inCart = items.find((i) => i._id === product._id || i.slug === product.slug)?.quantity || 0;
  const available = Math.max(0, product.stock - inCart);
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= product.lowStockThreshold;
  const canAdd = !soldOut && available > 0;
  const freeShip = product.price >= 2999;

  // "Recently viewed": remember this product, show the others
  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").filter((p) => p._id !== product._id);
      const slim = (({ _id, slug, name, price, compareAtPrice, stock, lowStockThreshold, brand, images: im, category, isFeatured }) =>
        ({ _id, slug, name, price, compareAtPrice, stock, lowStockThreshold, brand, images: im?.slice(0, 2), category: { name: category?.name }, isFeatured }))(product);
      localStorage.setItem(RECENT_KEY, JSON.stringify([slim, ...list].slice(0, 10)));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRecent(list.slice(0, 8));
    } catch { /* storage unavailable */ }
  }, [product]);

  const addToCart = () => { add(product, Math.min(qty, available)); setQty(1); };
  const buyNow = () => { add(product, Math.min(qty, available)); setOpen(false); router.push("/cart"); };
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast.success("Link copied to clipboard"); }
    catch { toast.error("Couldn’t copy the link"); }
  };

  // computed once on mount (client-only) so render stays pure and hydration-safe
  const [delivery] = useState(() => {
    const now = new Date();
    const d = (n) => new Date(now.getTime() + n * 864e5).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    return `${d(2)} – ${d(4)}`;
  });

  const checkPin = (e) => {
    e.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) { setPinResult({ error: "Enter a valid 6-digit pincode" }); return; }
    const [from, to] = METRO.includes(pin.slice(0, 2)) ? [2, 3] : [3, 5];
    const fmt = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    setPinResult({ pin, eta: `${fmt(from)} – ${fmt(to)}`, express: from === 2 });
  };

  const specs = [
    ["Brand", product.brand || "MStore"],
    ["Category", product.category?.name],
    ["SKU", product.sku],
    ["Availability", soldOut ? "Out of stock" : `${product.stock} units in stock`],
    ["Price", `${money(product.price)} (incl. taxes)`],
    ...(off > 0 ? [["MRP", money(product.compareAtPrice)]] : []),
    ["Photos", `${images.length} images`],
    ["Listed on", product.createdAt ? new Date(product.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—"],
  ];
  const highlights = [
    `Genuine ${product.brand || "MStore"} product, checked before dispatch`,
    "Dispatched within 24 hours of processing",
    freeShip ? "Ships free — this item qualifies for free delivery" : "Free delivery on orders over ₹2,999",
    "7-day easy returns on unused items",
  ];
  const TABS = [["description", "Description"], ["specs", "Specifications"], ["shipping", "Shipping & returns"]];

  return (
    <div className="pt-36 sm:pt-40">
      <div className="container-full">
        {/* Top bar: breadcrumb + actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted">
            <Link href="/" className="hover:text-ink">Home</Link><ChevronRight className="h-3 w-3" />
            <Link href="/shop" className="hover:text-ink">Shop</Link><ChevronRight className="h-3 w-3" />
            <Link href={`/shop?category=${product.category?.slug}`} className="hover:text-ink">{product.category?.name}</Link><ChevronRight className="h-3 w-3" />
            <span className="truncate text-ink">{product.name}</span>
          </nav>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link href={`/admin/products?edit=${product._id}`} className="flex h-9 items-center gap-1.5 rounded-full border border-ink/10 bg-paper px-3.5 text-xs font-semibold transition hover:border-ink" title="Edit in admin">
                <Pencil className="h-3.5 w-3.5" /> Edit product
              </Link>
            )}
            <button onClick={share} className="flex h-9 items-center gap-1.5 rounded-full border border-ink/10 bg-paper px-3.5 text-xs font-semibold transition hover:border-ink"><Share2 className="h-3.5 w-3.5" /> Share</button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] xl:gap-16">
          <Gallery images={images} name={product.name} off={off} soldOut={soldOut} />

          {/* ───── Buy box ───── */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Reveal>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/shop?category=${product.category?.slug}`} className="rounded-full bg-clay-soft px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-clay-dark transition hover:bg-clay hover:text-white">{product.category?.name}</Link>
                {product.isFeatured && <span className="flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest"><Sparkles className="h-3 w-3 text-clay" /> Featured</span>}
                {lowStock && <span className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-800"><Flame className="h-3 w-3" /> Selling fast</span>}
              </div>

              {product.brand && <p className="mt-5 text-sm font-semibold uppercase tracking-[0.2em] text-muted">{product.brand}</p>}
              <h1 className="mt-2 font-display text-[2.4rem] leading-[1.02] tracking-tight sm:text-[3.4rem]">{product.name}</h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <span>SKU <span className="font-semibold text-ink">{product.sku}</span></span>
                <span className="h-3 w-px bg-ink/15" />
                <span className="flex items-center gap-1.5"><Truck className="h-3.5 w-3.5" /> Ships in 24h</span>
                <span className="h-3 w-px bg-ink/15" />
                <span className="flex items-center gap-1.5"><RotateCcw className="h-3.5 w-3.5" /> 7-day returns</span>
              </p>

              {/* Price card */}
              <div className="mt-6 rounded-3xl border border-ink/8 bg-paper p-6">
                <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
                  <p className="font-display text-5xl leading-none">{money(product.price)}</p>
                  {off > 0 && <p className="pb-1 text-lg text-muted">MRP <span className="line-through">{money(product.compareAtPrice)}</span></p>}
                  {off > 0 && <span className="mb-1 rounded-full bg-clay px-2.5 py-1 text-xs font-bold text-white">{off}% off</span>}
                </div>
                <p className="mt-2 text-xs text-muted">
                  Inclusive of all taxes{off > 0 && <> · <span className="font-semibold text-moss">You save {money(product.compareAtPrice - product.price)}</span></>}
                </p>

                {/* Stock status: one clear line */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-ink/8 pt-5">
                  <p className={cn("flex items-center gap-2 text-sm font-semibold", soldOut ? "text-red-600" : lowStock ? "text-amber-700" : "text-moss")}>
                    <span className="relative flex h-2.5 w-2.5">
                      {!soldOut && lowStock && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-60" />}
                      <span className={cn("relative inline-flex h-2.5 w-2.5 rounded-full", soldOut ? "bg-red-500" : lowStock ? "bg-amber-500" : "bg-moss")} />
                    </span>
                    {soldOut ? "Out of stock" : product.stock === 1 ? "Last one left — order soon" : lowStock ? `Only ${product.stock} left — order soon` : `In stock · ${product.stock} available`}
                  </p>
                  {inCart > 0 && (
                    <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 rounded-full bg-moss/10 px-3 py-1 text-xs font-semibold text-moss transition hover:bg-moss/20">
                      <ShoppingBag className="h-3.5 w-3.5" /> {inCart} in your cart
                    </button>
                  )}
                </div>

                <div ref={buyRef} className="mt-5 grid grid-cols-[auto_1fr] gap-3 sm:grid-cols-[auto_1fr_1fr] lg:grid-cols-[auto_1fr] xl:grid-cols-[auto_1fr_1fr]">
                  {canAdd && <Qty size="lg" value={Math.min(qty, available)} max={available} onChange={setQty} />}
                  <motion.button whileTap={{ scale: 0.97 }} disabled={!canAdd} onClick={addToCart} className={cn("btn btn-primary h-12 !py-0 whitespace-nowrap", !canAdd && "col-span-full")}>
                    <ShoppingBag className="h-4 w-4" />
                    {soldOut ? "Out of stock" : available <= 0 ? "All stock in your cart" : inCart > 0 ? "Add more" : "Add to cart"}
                  </motion.button>
                  {canAdd && (
                    <motion.button whileTap={{ scale: 0.97 }} onClick={buyNow} className="btn btn-clay col-span-2 h-12 !py-0 whitespace-nowrap sm:col-span-1 lg:col-span-2 xl:col-span-1">
                      <Zap className="h-4 w-4" /> Buy it now
                    </motion.button>
                  )}
                </div>
              </div>

              {/* Highlights */}
              <ul className="mt-6 space-y-2.5">
                {highlights.map((h) => (
                  <li key={h} className="flex items-start gap-3 text-sm text-ink/75">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-moss/10 text-moss"><Check className="h-3 w-3" strokeWidth={3} /></span>{h}
                  </li>
                ))}
              </ul>

              {/* Delivery checker */}
              <div className="mt-6 rounded-3xl border border-ink/8 p-5">
                <p className="flex items-center gap-2 text-sm font-semibold"><MapPin className="h-4 w-4 text-clay" /> Check delivery</p>
                <form onSubmit={checkPin} className="mt-3 flex gap-2">
                  <input
                    value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "").slice(0, 6)); setPinResult(null); }}
                    inputMode="numeric" placeholder="Enter pincode" aria-label="Pincode"
                    className="h-11 min-w-0 flex-1 rounded-full border border-ink/12 bg-paper px-4 text-sm outline-none transition focus:border-ink"
                  />
                  <button className="btn btn-outline btn-sm !h-11 !px-5">Check</button>
                </form>
                {pinResult?.error ? (
                  <p className="mt-2 text-xs text-red-600">{pinResult.error}</p>
                ) : pinResult ? (
                  <p className="mt-3 flex items-start gap-2 text-sm"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-moss" />
                    <span>Delivery to <b>{pinResult.pin}</b> by <b>{pinResult.eta}</b>. <span className="text-muted">{freeShip ? "Free delivery." : "₹99, free over ₹2,999."}{pinResult.express && " Express zone."}</span></span>
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-muted">Usually delivered {delivery}. {freeShip ? "This item ships free." : "Free delivery over ₹2,999."}</p>
                )}
              </div>

              {/* Trust row */}
              <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-ink/8 bg-ink/8 sm:grid-cols-4">
                {PROMISES.map(([Icon, t]) => (
                  <div key={t} className="flex flex-col items-center gap-2 bg-canvas px-2 py-4 text-center">
                    <Icon className="h-5 w-5 text-clay" strokeWidth={1.6} />
                    <p className="text-[11px] font-semibold leading-tight">{t}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>

        {/* ───── Details tabs + help card ───── */}
        <section className="mt-24 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-12">
          <Reveal className="min-w-0 rounded-[32px] border border-ink/8 bg-paper p-5 sm:p-10">
            <div role="tablist" className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto border-b border-ink/10 px-1">
              {TABS.map(([k, l]) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                  className={cn("relative shrink-0 px-4 pb-4 text-sm font-semibold transition-colors", tab === k ? "text-ink" : "text-muted hover:text-ink")}>
                  {l}
                  {tab === k && <motion.span layoutId="pdp-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-clay" />}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={tab} role="tabpanel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }} className="pt-8">
                {tab === "description" && (
                  <div className="grid gap-10 md:grid-cols-[1.3fr_1fr]">
                    <div>
                      <h3 className="font-display text-2xl">About this product</h3>
                      <p className="mt-4 leading-relaxed text-ink/75">{product.description}</p>
                      {product.tags?.length > 0 && (
                        <div className="mt-6 flex flex-wrap gap-2">
                          {product.tags.map((t) => <Link key={t} href={`/shop?search=${encodeURIComponent(t)}`} className="rounded-full border border-ink/10 bg-canvas px-3 py-1 text-xs capitalize transition hover:border-ink">#{t}</Link>)}
                        </div>
                      )}
                    </div>
                    <div className="rounded-3xl bg-canvas p-6">
                      <p className="eyebrow">At a glance</p>
                      <dl className="mt-4 space-y-3 text-sm">
                        {specs.slice(0, 4).map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-4 border-b border-ink/8 pb-3 last:border-0 last:pb-0"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
                        ))}
                      </dl>
                    </div>
                  </div>
                )}
                {tab === "specs" && (
                  <dl className="grid overflow-hidden rounded-2xl border border-ink/8 sm:grid-cols-2">
                    {specs.map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 border-b border-ink/8 px-5 py-4 text-sm odd:bg-canvas/60 sm:[&:nth-last-child(-n+2)]:border-b-0">
                        <dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {tab === "shipping" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      [Truck, "Fast dispatch", "Packed and dispatched within 24 hours of the order being processed. Free delivery on orders over ₹2,999; ₹99 otherwise."],
                      [Clock, "Cancel any time while pending", "Changed your mind? Pending orders can be cancelled from your order page — the stock returns to the shelf instantly."],
                      [RotateCcw, "7-day easy returns", "Unused items in original packaging can be returned within 7 days of delivery for a full refund."],
                      [ShieldCheck, "Safe & verified", "Prices and stock are verified by our server at checkout, so what you see is what you pay."],
                    ].map(([Icon, t, d]) => (
                      <div key={t} className="flex gap-4 rounded-2xl bg-canvas p-5">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-clay-soft text-clay"><Icon className="h-5 w-5" /></span>
                        <div><p className="font-semibold">{t}</p><p className="mt-1 text-sm leading-relaxed text-muted">{d}</p></div>
                      </div>
                    ))}
                    <div className="flex gap-5 text-xs font-semibold sm:col-span-2">
                      <Link href="/shipping-policy" className="link-underline">Read the shipping policy</Link>
                      <Link href="/returns" className="link-underline">Returns & refunds</Link>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </Reveal>

          <Reveal delay={0.1} className="relative overflow-hidden rounded-[32px] bg-ink p-8 text-canvas">
            <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-clay/25 blur-3xl" />
            <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-clay text-white"><Headphones className="h-5 w-5" /></span>
            <h3 className="relative mt-6 font-display text-3xl leading-tight">Questions about this product?</h3>
            <p className="relative mt-3 text-sm leading-relaxed text-canvas/60">Our team answers within one working day, Mon–Sat, 10am–7pm.</p>
            <div className="relative mt-8 space-y-2">
              <Link href="/contact" className="flex items-center justify-between rounded-2xl bg-white/[0.06] px-4 py-3.5 text-sm font-semibold transition hover:bg-white/[0.12]"><span className="flex items-center gap-3"><Mail className="h-4 w-4 text-[#e8a27f]" /> Send us a message</span><ArrowUpRight className="h-4 w-4" /></Link>
              <a href="tel:+918040002026" className="flex items-center justify-between rounded-2xl bg-white/[0.06] px-4 py-3.5 text-sm font-semibold transition hover:bg-white/[0.12]"><span className="flex items-center gap-3"><Phone className="h-4 w-4 text-[#e8a27f]" /> +91 80 4000 2026</span><ArrowUpRight className="h-4 w-4" /></a>
              <Link href="/faq" className="flex items-center justify-between rounded-2xl bg-white/[0.06] px-4 py-3.5 text-sm font-semibold transition hover:bg-white/[0.12]"><span className="flex items-center gap-3"><HelpCircle className="h-4 w-4 text-[#e8a27f]" /> Read the FAQ</span><ArrowUpRight className="h-4 w-4" /></Link>
            </div>
          </Reveal>
        </section>

        {/* ───── Promise strip ───── */}
        <Stagger className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[28px] border border-ink/8 bg-ink/8 lg:grid-cols-4">
          {PROMISES.map(([Icon, t, d]) => (
            <StaggerItem key={t} className="group flex items-center gap-4 bg-canvas p-5 transition-colors hover:bg-paper sm:p-7">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-clay-soft text-clay transition-transform duration-500 group-hover:-rotate-6"><Icon className="h-5 w-5" /></span>
              <div className="min-w-0"><p className="font-display text-lg leading-tight">{t}</p><p className="mt-0.5 text-xs text-muted">{d}</p></div>
            </StaggerItem>
          ))}
        </Stagger>

        {related?.length > 0 && (
          <section className="mt-28">
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">From {product.category?.name} & beyond</p>
                <h2 className="mt-3 font-display text-4xl sm:text-5xl">You may <span className="italic text-clay">also like</span></h2>
              </div>
              <Link href="/shop" className="btn btn-outline group">Shop all products <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
            </Reveal>
            <ProductRail className="mt-10" products={related} />
          </section>
        )}

        {recent.length >= 4 && (
          <section className="mt-24">
            <Reveal className="flex items-end justify-between gap-4">
              <h2 className="font-display text-3xl sm:text-4xl">Recently <span className="italic text-clay">viewed</span></h2>
              <span className="text-xs text-muted">{recent.length} item{recent.length > 1 ? "s" : ""}</span>
            </Reveal>
            <ProductRail className="mt-8" products={recent} itemClass="w-[46%] sm:w-[30%] md:w-[22%] lg:w-[16%]" />
          </section>
        )}
      </div>

      {/* Sticky buy bar */}
      <AnimatePresence>
        {!buyVisible && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={{ duration: 0.4, ease: EASE }} className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/8 bg-canvas/95 backdrop-blur-xl">
            <div className="container-full flex items-center gap-4 py-3">
              <img src={images[0]} alt="" className="h-12 w-12 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{product.name}</p>
                <p className="text-sm text-muted">{money(product.price)}{off > 0 && <span className="ml-2 text-xs line-through">{money(product.compareAtPrice)}</span>}</p>
              </div>
              {canAdd && <button onClick={buyNow} className="btn btn-clay btn-sm !px-5 max-sm:hidden"><Zap className="h-4 w-4" /> Buy now</button>}
              <button disabled={!canAdd} onClick={addToCart} className="btn btn-primary btn-sm !px-5">
                <ShoppingBag className="h-4 w-4" /> <span className="max-sm:hidden">{soldOut ? "Out of stock" : "Add to cart"}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────── Gallery: thumbnails + swipe slider + hover zoom + lightbox ───────────── */

function Gallery({ images, name, off, soldOut }) {
  const [[index, dir], setState] = useState([0, 0]);
  const [zoom, setZoom] = useState(null);
  const [lightbox, setLightbox] = useState(false);
  const count = images.length;

  const go = (d) => setState(([i]) => [(i + d + count) % count, d]);
  const goTo = (i) => setState(([cur]) => [i, i > cur ? 1 : -1]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape") setLightbox(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  useEffect(() => {
    document.body.style.overflow = lightbox ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [lightbox]);

  const variants = {
    enter: (d) => ({ x: d > 0 ? "100%" : d < 0 ? "-100%" : 0, opacity: d === 0 ? 0 : 1 }),
    center: { x: 0, opacity: 1 },
    exit: (d) => ({ x: d > 0 ? "-30%" : "30%", opacity: 0 }),
  };

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[88px_1fr]">
      {/* Thumbnails */}
      <div className="scrollbar-none order-2 -m-1 flex gap-3 overflow-x-auto p-1 lg:order-1 lg:flex-col">
        {images.map((src, i) => (
          <button key={src + i} onClick={() => goTo(i)} aria-label={`Show image ${i + 1}`}
            className={cn("relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl transition-all duration-300 lg:h-[106px] lg:w-[88px]", index === i ? "ring-2 ring-ink ring-offset-2 ring-offset-canvas" : "opacity-55 hover:opacity-100")}>
            <img src={src} alt="" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }} />
          </button>
        ))}
      </div>

      {/* Main slider */}
      <div className="order-1 lg:order-2">
        <div
          className="group relative aspect-[4/5] cursor-zoom-in overflow-hidden rounded-[32px] bg-sand lg:max-h-[calc(100svh-170px)] lg:min-h-[560px] lg:w-full"
          onMouseMove={onMove} onMouseLeave={() => setZoom(null)} onClick={() => setLightbox(true)}
        >
          <AnimatePresence initial={false} custom={dir}>
            <motion.img
              key={index}
              src={images[index]}
              alt={`${name} — image ${index + 1}`}
              custom={dir}
              variants={variants}
              initial="enter" animate="center" exit="exit"
              transition={{ x: { duration: 0.6, ease: EASE }, opacity: { duration: 0.4 } }}
              drag={count > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.6}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60 || info.velocity.x < -400) go(1);
                else if (info.offset.x > 60 || info.velocity.x > 400) go(-1);
              }}
              onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
              style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              className={cn("absolute inset-0 h-full w-full select-none object-cover transition-[scale] duration-500 ease-out-expo", zoom && "lg:scale-[1.6]", soldOut && "grayscale-[50%]")}
              draggable={false}
            />
          </AnimatePresence>

          <div className="pointer-events-none absolute left-5 top-5 flex flex-col items-start gap-2">
            {off > 0 && <span className="rounded-full bg-clay px-3 py-1.5 text-xs font-bold text-white">Save {off}%</span>}
            {soldOut && <span className="rounded-full bg-ink px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-canvas">Sold out</span>}
          </div>
          <span className="pointer-events-none absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-canvas/85 opacity-0 backdrop-blur transition group-hover:opacity-100"><Expand className="h-4 w-4" /></span>

          {count > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous image" className="absolute left-4 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-canvas/90 shadow-lg backdrop-blur transition-all duration-300 hover:bg-ink hover:text-canvas lg:-translate-x-4 lg:opacity-0 lg:group-hover:translate-x-0 lg:group-hover:opacity-100"><ChevronLeft className="h-5 w-5" /></button>
              <button onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next image" className="absolute right-4 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-canvas/90 shadow-lg backdrop-blur transition-all duration-300 hover:bg-ink hover:text-canvas lg:translate-x-4 lg:opacity-0 lg:group-hover:translate-x-0 lg:group-hover:opacity-100"><ChevronRight className="h-5 w-5" /></button>
              <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                {images.map((_, i) => (
                  <button key={i} onClick={() => goTo(i)} aria-label={`Go to image ${i + 1}`} className={cn("h-1.5 rounded-full transition-all duration-500", i === index ? "w-8 bg-canvas" : "w-1.5 bg-canvas/50 hover:bg-canvas/80")} />
                ))}
              </div>
              <span className="pointer-events-none absolute bottom-4 right-5 rounded-full bg-ink/60 px-2.5 py-1 text-[11px] font-semibold text-canvas backdrop-blur">{index + 1} / {count}</span>
            </>
          )}
        </div>
        <p className="mt-3 text-center text-xs text-muted lg:hidden">Swipe to see more · tap to enlarge</p>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div className="fixed inset-0 z-[80] flex flex-col bg-ink/95 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between p-5 text-canvas">
              <p className="text-sm"><span className="font-display text-lg">{name}</span> <span className="ml-3 text-canvas/50">{index + 1} / {count}</span></p>
              <button onClick={() => setLightbox(false)} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"><X className="h-5 w-5" /></button>
            </div>
            <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4" onClick={() => setLightbox(false)}>
              <AnimatePresence initial={false} custom={dir} mode="popLayout">
                <motion.img key={index} src={images[index]} alt="" custom={dir} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.5, ease: EASE }}
                  className="max-h-[78vh] max-w-full rounded-2xl object-contain" onClick={(e) => e.stopPropagation()} />
              </AnimatePresence>
              {count > 1 && (
                <>
                  <button onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous image" className="absolute left-4 grid h-14 w-14 place-items-center rounded-full bg-white/10 text-canvas transition hover:bg-white/25 sm:left-8"><ChevronLeft className="h-6 w-6" /></button>
                  <button onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next image" className="absolute right-4 grid h-14 w-14 place-items-center rounded-full bg-white/10 text-canvas transition hover:bg-white/25 sm:right-8"><ChevronRight className="h-6 w-6" /></button>
                </>
              )}
            </div>
            <div className="flex justify-center gap-3 p-5">
              {images.map((src, i) => (
                <button key={src + i} onClick={() => goTo(i)} className={cn("h-16 w-14 overflow-hidden rounded-xl transition", i === index ? "ring-2 ring-canvas" : "opacity-40 hover:opacity-80")} aria-label={`Show image ${i + 1}`}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-5 text-left font-semibold" aria-expanded={open}>
        {title}
        <span className="grid h-7 w-7 place-items-center rounded-full border border-ink/10">{open ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
            <div className="pb-6 text-sm text-ink/70">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-full grid gap-10 pt-44 lg:grid-cols-[1.2fr_1fr]">
      <Skeleton className="aspect-[4/5] !rounded-[32px]" />
      <div className="space-y-4"><Skeleton className="h-6 w-32 !rounded-full" /><Skeleton className="h-16 w-3/4" /><Skeleton className="h-20 w-full" /><Skeleton className="h-12 w-48" /><Skeleton className="h-14 w-full !rounded-full" /></div>
    </div>
  );
}
