"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Boxes, ChevronLeft, Contact, FolderTree, LayoutDashboard, LogOut, Mail, Menu, Package, Receipt, Store, Users, X } from "lucide-react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/lib/useFetch";
import { cn, initials } from "@/lib/format";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/orders", label: "Orders", icon: Receipt },
  { href: "/admin/customers", label: "Customers", icon: Contact },
  { href: "/admin/users", label: "Team & Access", icon: Users, badge: "pending" },
  { href: "/admin/messages", label: "Messages", icon: Mail, badge: "messages" },
];

export default function AdminLayout({ children }) {
  return (
    <RequireAuth roles={["admin", "superadmin"]}>
      <Shell>{children}</Shell>
    </RequireAuth>
  );
}

function Shell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isSuperAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const pending = useFetch("/users", { query: { status: "pending", limit: 1 } });
  const pendingCount = pending.data?.statusCounts?.pending ?? 0;
  const inbox = useFetch("/contact", { query: { status: "new", limit: 1 } });
  const badges = { pending: pendingCount, messages: inbox.data?.statusCounts?.new ?? 0 };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => { pending.reload(); inbox.reload(); /* refresh badges on navigation */ }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const active = (href) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const current = NAV.find((n) => active(n.href));

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-canvas">
      <div className="flex h-20 items-center justify-between px-6">
        <Link href="/admin" className="flex items-baseline gap-1">
          <span className="font-display text-2xl font-semibold">MStore</span>
          <span className="h-1.5 w-1.5 rounded-full bg-clay" />
          <span className="ml-2 rounded-md bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-canvas/70">{isSuperAdmin ? "Super" : "Admin"}</span>
        </Link>
        <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 lg:hidden" aria-label="Close menu"><X className="h-4 w-4" /></button>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-canvas/35">Manage</p>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={cn("group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors", active(n.href) ? "text-ink" : "text-canvas/65 hover:bg-white/5 hover:text-canvas")}>
            {active(n.href) && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl bg-canvas" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <n.icon className="relative h-[18px] w-[18px] transition-transform group-hover:scale-110" />
            <span className="relative flex-1">{n.label}</span>
            {n.badge && badges[n.badge] > 0 && (
              <span className={cn("relative grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-bold", active(n.href) ? "bg-clay text-white" : "bg-clay text-white")}>{badges[n.badge]}</span>
            )}
          </Link>
        ))}
        <div className="pt-6">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-canvas/35">Store</p>
          <Link href="/shop" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-canvas/65 transition hover:bg-white/5 hover:text-canvas"><Store className="h-[18px] w-[18px]" /> View storefront</Link>
        </div>
      </nav>
      <div className="m-3 rounded-2xl bg-white/5 p-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-clay text-sm font-bold">{initials(user.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-[11px] text-canvas/50">{user.email}</p>
          </div>
          <button onClick={async () => { await logout(); router.push("/login"); }} className="grid h-9 w-9 place-items-center rounded-full text-canvas/60 transition hover:bg-white/10 hover:text-canvas" aria-label="Sign out"><LogOut className="h-4 w-4" /></button>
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
            <span className="text-muted">Admin</span>
            <ChevronLeft className="h-3.5 w-3.5 rotate-180 text-muted" />
            <span className="font-semibold">{current?.label ?? "Dashboard"}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden rounded-full bg-white px-3 py-1.5 text-xs font-medium text-muted shadow-sm sm:block">
              {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
            </span>
          </div>
        </header>
        <motion.main key={pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="px-4 py-8 sm:px-8">
          {children}
        </motion.main>
      </div>
    </div>
  );
}
