"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, ChevronDown, LayoutDashboard, LogOut, Menu, Package, Search, ShoppingBag, Truck, User, UserRound, X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useFetch } from "@/lib/useFetch";
import { FALLBACK_IMG, cn, initials } from "@/lib/format";

const ANNOUNCEMENTS = [
  "Free delivery on orders over ₹2,999 · Dispatch within 24 hours",
  "Live inventory — what you see in stock is what we have on the shelf",
  "Easy 7-day returns on unused items · See our returns policy",
];

const HELP = [
  { href: "/faq", label: "FAQ" },
  { href: "/shipping-policy", label: "Shipping Policy" },
  { href: "/returns", label: "Returns & Refunds" },
  { href: "/contact", label: "Contact Us" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin, isCustomer, logout, ready } = useAuth();
  const { count, setOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState(null); // "shop" | "help" | "account" | null
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState("");
  const [annIdx, setAnnIdx] = useState(0);
  const { scrollY } = useScroll();
  const headerRef = useRef(null);
  const cats = useFetch("/categories");
  const featured = useFetch("/products", { query: { featured: "true", limit: 2 } });

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    setHidden(y > 500 && y > prev && !mobile && !menu);
  });

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMobile(false); setMenu(null); setSearch(false); }, [pathname]);
  useEffect(() => { document.documentElement.dataset.navHidden = String(hidden); }, [hidden]);
  useEffect(() => {
    const t = setInterval(() => setAnnIdx((i) => (i + 1) % ANNOUNCEMENTS.length), 4500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const close = (e) => headerRef.current && !headerRef.current.contains(e.target) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const active = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href.split("?")[0]));
  const solid = scrolled || menu || pathname !== "/";

  const submitSearch = (e) => {
    e.preventDefault();
    router.push(`/shop?search=${encodeURIComponent(q.trim())}`);
    setSearch(false);
  };
  const doLogout = async () => { await logout(); router.push("/"); };

  const navItem = "relative flex items-center gap-1 px-3 py-2 text-[13px] font-semibold uppercase tracking-[0.12em] transition-colors";

  return (
    <>
      <motion.header
        ref={headerRef}
        animate={{ y: hidden ? "-100%" : "0%" }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-0 z-50"
        onMouseLeave={() => (menu === "shop" || menu === "help") && setMenu(null)}
      >
        {/* Announcement bar */}
        <div className={cn("overflow-hidden bg-ink text-canvas transition-all duration-500", scrolled ? "h-0" : "h-9")}>
          <div className="container-x flex h-9 items-center justify-center gap-2 text-[11px] font-medium tracking-wide sm:text-xs">
            <Truck className="h-3.5 w-3.5 shrink-0 text-clay" />
            <AnimatePresence mode="wait">
              <motion.span key={annIdx} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.4 }} className="truncate">
                {ANNOUNCEMENTS[annIdx]}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        <div className={cn("border-b transition-all duration-500", solid ? "border-ink/8 bg-canvas/90 backdrop-blur-xl" : "border-transparent bg-transparent")}>
          <div className={cn("container-x grid grid-cols-[1fr_auto_1fr] items-center transition-all duration-500", scrolled ? "h-16" : "h-[74px]")}>
            {/* Left: desktop nav / mobile burger */}
            <div className="flex items-center">
              <button onClick={() => setMobile(true)} aria-label="Open menu" className="-ml-2 grid h-10 w-10 place-items-center rounded-full transition hover:bg-ink/6 lg:hidden">
                <Menu className="h-5 w-5" />
              </button>
              <nav className="hidden items-center lg:flex">
                <button onMouseEnter={() => setMenu("shop")} onClick={() => setMenu(menu === "shop" ? null : "shop")} className={cn(navItem, active("/shop") || menu === "shop" ? "text-ink" : "text-ink/60 hover:text-ink")} aria-expanded={menu === "shop"}>
                  Shop <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-300", menu === "shop" && "rotate-180")} />
                </button>
                {[["/shop?sort=-createdAt", "New In"], ["/shop?onSale=true", "Sale"], ["/about", "About"]].map(([href, label]) => (
                  <Link key={href} href={href} onMouseEnter={() => setMenu(null)} className={cn(navItem, "group", active(href) && href !== "/shop?sort=-createdAt" && href !== "/shop?onSale=true" ? "text-ink" : "text-ink/60 hover:text-ink", label === "Sale" && "!text-clay")}>
                    {label}
                    <span className="absolute inset-x-3 bottom-1 h-px origin-left scale-x-0 bg-current transition-transform duration-500 ease-out-expo group-hover:scale-x-100" />
                  </Link>
                ))}
                <button onMouseEnter={() => setMenu("help")} onClick={() => setMenu(menu === "help" ? null : "help")} className={cn(navItem, menu === "help" ? "text-ink" : "text-ink/60 hover:text-ink")} aria-expanded={menu === "help"}>
                  Help <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-300", menu === "help" && "rotate-180")} />
                </button>
              </nav>
            </div>

            {/* Center: logo */}
            <Link href="/" className="group flex flex-col items-center leading-none" aria-label="MStore home">
              <span className="flex items-baseline gap-0.5 font-display text-[28px] font-semibold tracking-tight sm:text-[32px]">
                MStore<span className="h-2 w-2 rounded-full bg-clay transition-transform duration-500 group-hover:scale-150" />
              </span>
              <span className={cn("mt-0.5 text-[8px] font-bold uppercase tracking-[0.42em] text-muted transition-all duration-500", scrolled ? "h-0 opacity-0" : "h-3 opacity-100")}>Est. 2026 · Goods</span>
            </Link>

            {/* Right: actions */}
            <div className="flex items-center justify-end gap-0.5">
              {isAdmin && (
                <Link href="/admin" className="mr-1 hidden items-center gap-1.5 rounded-full bg-clay-soft px-3.5 py-2 text-xs font-bold text-clay-dark transition hover:bg-clay hover:text-white xl:inline-flex">
                  <LayoutDashboard className="h-3.5 w-3.5" /> Admin
                </Link>
              )}
              <button onClick={() => setSearch(true)} aria-label="Search" className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-ink/6">
                <Search className="h-[18px] w-[18px]" />
              </button>
              {ready && user ? (
                <div className="relative ml-0.5 hidden sm:block">
                  <button onClick={() => setMenu(menu === "account" ? null : "account")} className="flex items-center gap-2 rounded-full border border-ink/10 py-1 pl-1 pr-3 transition hover:border-ink/30" aria-expanded={menu === "account"}>
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-bold text-canvas">{initials(user.name)}</span>
                    <span className="max-w-[90px] truncate text-sm font-medium">{user.name.split(" ")[0]}</span>
                  </button>
                  <AnimatePresence>
                {menu === "account" && user && (
                  <motion.div initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }} transition={{ duration: 0.2 }}
                    className="absolute right-0 top-full z-10 mt-3 w-64 origin-top-right overflow-hidden rounded-2xl border border-ink/8 bg-white p-1.5 shadow-xl">
                    <div className="px-3 py-2.5">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                      <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-clay">{user.role}</p>
                    </div>
                    <div className="my-1 h-px bg-ink/6" />
                    {isCustomer ? (
                      <>
                        <MenuLink href="/account" icon={LayoutDashboard}>My account</MenuLink>
                        <MenuLink href="/account/orders" icon={Package}>My orders</MenuLink>
                        <MenuLink href="/account/profile" icon={User}>Profile</MenuLink>
                      </>
                    ) : (
                      <>
                        <MenuLink href="/profile" icon={User}>Profile</MenuLink>
                        <MenuLink href="/orders" icon={Package}>My orders</MenuLink>
                      </>
                    )}
                    {isAdmin && <MenuLink href="/admin" icon={LayoutDashboard}>Admin panel</MenuLink>}
                    <button onClick={doLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50">
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </motion.div>
                )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link href="/signin" aria-label="Sign in" className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-ink/6">
                  <UserRound className="h-[18px] w-[18px]" />
                </Link>
              )}
              <button onClick={() => setOpen(true)} aria-label="Cart" className="relative grid h-10 w-10 place-items-center rounded-full transition hover:bg-ink/6">
                <ShoppingBag className="h-[18px] w-[18px]" />
                <AnimatePresence>
                  {count > 0 && (
                    <motion.span key={count} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-clay px-1 text-[10px] font-bold text-white">
                      {count}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>

        {/* Mega menu: Shop */}
        <AnimatePresence>
          {menu === "shop" && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="absolute inset-x-0 border-b border-ink/8 bg-canvas shadow-[0_30px_60px_-30px_rgba(20,19,17,0.25)]">
              <div className="container-x grid grid-cols-[1.2fr_0.8fr_1.4fr] gap-10 py-10">
                <div>
                  <p className="eyebrow">Departments</p>
                  <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-1">
                    {cats.data?.items?.map((c, i) => (
                      <motion.li key={c._id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                        <Link href={`/shop?category=${c.slug}`} className="group flex items-center justify-between rounded-lg py-2 font-display text-xl transition-colors hover:text-clay">
                          <span className="transition-transform duration-300 group-hover:translate-x-1">{c.name}</span>
                          <span className="text-xs text-muted">{c.productCount}</span>
                        </Link>
                      </motion.li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="eyebrow">Discover</p>
                  <ul className="mt-5 space-y-3 text-sm">
                    {[["/shop", "Shop all products"], ["/shop?sort=-createdAt", "New arrivals"], ["/shop?featured=true", "Featured edit"], ["/shop?onSale=true", "On sale"], ["/shop?inStock=true&sort=-stock", "Ready to ship"], ["/categories", "Browse categories"]].map(([href, l]) => (
                      <li key={href}><Link href={href} className="link-underline text-ink/75 hover:text-ink">{l}</Link></li>
                    ))}
                  </ul>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {(featured.data?.items ?? []).map((p) => (
                    <Link key={p._id} href={`/products/${p.slug}`} className="group">
                      <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
                        <img src={p.images?.[0] || FALLBACK_IMG} alt={p.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      </div>
                      <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-clay">Featured</p>
                      <p className="flex items-center gap-1 text-sm font-semibold">{p.name} <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" /></p>
                    </Link>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          {menu === "help" && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="absolute inset-x-0 border-b border-ink/8 bg-canvas shadow-[0_30px_60px_-30px_rgba(20,19,17,0.25)]">
              <div className="container-x grid grid-cols-4 gap-4 py-8">
                {HELP.map((h, i) => (
                  <motion.div key={h.href} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Link href={h.href} className="group flex items-center justify-between rounded-2xl border border-ink/8 bg-paper p-5 transition hover:border-ink hover:bg-ink hover:text-canvas">
                      <span className="font-display text-xl">{h.label}</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:-rotate-45" />
                    </Link>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Search overlay */}
      <AnimatePresence>
        {search && (
          <motion.div className="fixed inset-0 z-[70] bg-ink/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSearch(false)}>
            <motion.form onSubmit={submitSearch} onClick={(e) => e.stopPropagation()} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.5 }} className="bg-canvas">
              <div className="container-x py-8">
                <div className="flex items-center gap-4 border-b border-ink/15 pb-4">
                  <Search className="h-6 w-6 text-muted" />
                  <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, brands, SKUs…" className="flex-1 bg-transparent font-display text-2xl outline-none placeholder:text-ink/30 sm:text-4xl" />
                  <button type="button" onClick={() => setSearch(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/6" aria-label="Close search"><X className="h-5 w-5" /></button>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted">Popular:</span>
                  {["Headphones", "Sneakers", "Watch", "Coffee", "Linen", "Serum"].map((t) => (
                    <button type="button" key={t} onClick={() => { router.push(`/shop?search=${t}`); setSearch(false); }} className="rounded-full border border-ink/10 px-3 py-1 transition hover:border-ink hover:bg-ink hover:text-canvas">{t}</button>
                  ))}
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobile && (
          <motion.div className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-ink text-canvas lg:hidden" initial={{ clipPath: "circle(0% at 6% 4%)" }} animate={{ clipPath: "circle(150% at 6% 4%)" }} exit={{ clipPath: "circle(0% at 6% 4%)" }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
            <div className="container-x flex h-20 shrink-0 items-center justify-between">
              <span className="font-display text-2xl font-semibold">MStore<span className="text-clay">.</span></span>
              <button onClick={() => setMobile(false)} className="grid h-10 w-10 place-items-center rounded-full bg-white/10" aria-label="Close menu"><X className="h-5 w-5" /></button>
            </div>
            <nav className="container-x mt-2 flex flex-col">
              {[["/", "Home"], ["/shop", "Shop all"], ["/categories", "Categories"], ["/shop?sort=-createdAt", "New In"], ["/shop?onSale=true", "Sale"], ["/about", "About"], ...(isCustomer ? [["/account", "My account"], ["/account/orders", "My orders"]] : user ? [["/orders", "My orders"], ["/profile", "Profile"]] : []), ...(isAdmin ? [["/admin", "Admin panel"]] : [])].map(([href, label], i) => (
                <motion.div key={href} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.045, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
                  <Link href={href} className={cn("block border-b border-white/10 py-3.5 font-display text-3xl", pathname === href && "italic text-clay")}>{label}</Link>
                </motion.div>
              ))}
              <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-canvas/70">
                {[...HELP, { href: "/privacy-policy", label: "Privacy Policy" }, { href: "/terms", label: "Terms & Conditions" }].map((h) => <Link key={h.href} href={h.href} className="py-1 hover:text-canvas">{h.label}</Link>)}
              </div>
            </nav>
            <div className="container-x mt-auto pb-10 pt-8">
              {user ? (
                <button onClick={doLogout} className="btn w-full bg-white/10 text-canvas hover:bg-white/20"><LogOut className="h-4 w-4" /> Sign out</button>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/signin" className="btn bg-canvas text-ink">Sign in</Link>
                  <Link href="/signup" className="btn border border-white/20 text-canvas">Create account</Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MenuLink({ href, icon: Icon, children }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink/80 transition hover:bg-ink/5 hover:text-ink">
      <Icon className="h-4 w-4" /> {children}
    </Link>
  );
}
