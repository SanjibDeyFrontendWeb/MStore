"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, LayoutDashboard, LogOut, Menu, Package, ShoppingBag, Store, UserRound, X } from "lucide-react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { cn, initials } from "@/lib/format";

const NAV = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/orders", label: "My orders", icon: Package },
  { href: "/account/profile", label: "Profile & security", icon: UserRound },
];

/** Shopper dashboard — same shell as the admin panel, scoped to the customer's own data. */
export default function AccountLayout({ children }) {
  return (
    <RequireAuth audience="customer">
      <Shell>{children}</Shell>
    </RequireAuth>
  );
}

function Shell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [open, setOpen] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(false), [pathname]);

  const active = (href) => (href === "/account" ? pathname === "/account" : pathname.startsWith(href));
  const current = NAV.find((n) => active(n.href));

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-canvas">
      <div className="flex h-20 items-center justify-between px-6">
        <Link href="/" className="flex items-baseline gap-1">
          <span className="font-display text-2xl font-semibold">MStore</span>
          <span className="h-1.5 w-1.5 rounded-full bg-clay" />
          <span className="ml-2 rounded-md bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-canvas/70">Account</span>
        </Link>
        <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 lg:hidden" aria-label="Close menu"><X className="h-4 w-4" /></button>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-canvas/35">My account</p>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={cn("group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors", active(n.href) ? "text-ink" : "text-canvas/65 hover:bg-white/5 hover:text-canvas")}>
            {active(n.href) && <motion.span layoutId="account-nav" className="absolute inset-0 rounded-xl bg-canvas" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <n.icon className="relative h-[18px] w-[18px] transition-transform group-hover:scale-110" />
            <span className="relative flex-1">{n.label}</span>
          </Link>
        ))}
        <div className="pt-6">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-canvas/35">Store</p>
          <Link href="/shop" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-canvas/65 transition hover:bg-white/5 hover:text-canvas"><Store className="h-[18px] w-[18px]" /> Continue shopping</Link>
          <Link href="/cart" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-canvas/65 transition hover:bg-white/5 hover:text-canvas">
            <ShoppingBag className="h-[18px] w-[18px]" /> <span className="flex-1">Cart</span>
            {count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-clay px-1.5 text-[10px] font-bold text-white">{count}</span>}
          </Link>
        </div>
      </nav>
      <div className="m-3 rounded-2xl bg-white/5 p-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-clay text-sm font-bold">{initials(user.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-[11px] text-canvas/50">{user.email}</p>
          </div>
          <button onClick={async () => { await logout(); router.push("/"); }} className="grid h-9 w-9 place-items-center rounded-full text-canvas/60 transition hover:bg-white/10 hover:text-canvas" aria-label="Sign out"><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f1ec]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] lg:block">{sidebar}</aside>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside className="absolute inset-y-0 left-0 w-[280px]" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }}>{sidebar}</motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-ink/8 bg-[#f4f1ec]/85 px-4 backdrop-blur-xl sm:px-8">
          <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5 lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted">My account</span>
            <ChevronLeft className="h-3.5 w-3.5 rotate-180 text-muted" />
            <span className="font-semibold">{pathname.match(/^\/account\/orders\/./) ? "Order details" : current?.label ?? "Overview"}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/shop" className="hidden rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold shadow-sm transition hover:bg-ink hover:text-canvas sm:inline-flex">Back to store</Link>
          </div>
        </header>
        <motion.main key={pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="px-4 py-8 sm:px-8">
          {children}
        </motion.main>
      </div>
    </div>
  );
}
