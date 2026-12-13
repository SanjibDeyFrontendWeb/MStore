"use client";

import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Boxes, IndianRupee, Package, PackageX, Receipt, ShoppingCart, TrendingUp, UserCheck, Wallet } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useFetch } from "@/lib/useFetch";
import { PageHeader, StatCard } from "@/components/admin/kit";
import { ErrorState, Skeleton, StatusBadge, StockPill } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { FALLBACK_IMG, dateTime, money, moneyCompact, number, shortDay } from "@/lib/format";

const STATUS_COLORS = { pending: "#d97706", processing: "#0284c7", shipped: "#7c3aed", completed: "#059669", cancelled: "#dc2626" };

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch("/dashboard/stats");

  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const c = data?.cards;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageHeader
        title={<>{greet}, <span className="italic text-clay">{user.name.split(" ")[0]}</span></>}
        subtitle="Here’s what’s happening in the store today. Every figure is computed live with MongoDB aggregations."
        actions={<><Link href="/admin/products?new=1" className="btn-primary btn-sm">+ Add product</Link><Link href="/admin/orders" className="btn-outline btn-sm !bg-white">View orders</Link></>}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-[132px] !rounded-2xl" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Today’s revenue" value={c.todayRevenue} format={money} icon={IndianRupee} tone="ink" hint={`${c.todayOrders} order${c.todayOrders === 1 ? "" : "s"} today`} delay={0} />
          <StatCard label="Total revenue" value={c.totalRevenue} format={moneyCompact} icon={TrendingUp} tone="moss" hint={`Avg. order ${money(c.avgOrderValue)}`} delay={0.05} />
          <StatCard label="Orders" value={c.totalOrders} icon={Receipt} tone="sky" hint={`${number(c.unitsSold)} units sold`} delay={0.1} />
          <StatCard label="Inventory value" value={c.inventoryValue} format={moneyCompact} icon={Wallet} tone="clay" hint={`${number(c.unitsInStock)} units on hand`} delay={0.15} />
          <StatCard label="Products" value={c.products} icon={Package} tone="ink" hint="Across all categories" delay={0.2} />
          <StatCard label="Low stock" value={c.lowStock} icon={AlertTriangle} tone="amber" hint="At or below threshold" delay={0.25} highlight={c.lowStock > 0} />
          <StatCard label="Out of stock" value={c.outOfStock} icon={PackageX} tone="red" hint="Need restocking" delay={0.3} />
          <StatCard label="Pending approvals" value={c.pendingApprovals} icon={UserCheck} tone="amber" hint={c.pendingApprovals ? <Link href="/admin/users?status=pending" className="font-semibold text-clay">Review now →</Link> : "All caught up"} delay={0.35} />
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="admin-card p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Daily revenue · last 14 days</p>
              <p className="mt-1 font-display text-3xl">{data ? money(data.daily.reduce((s, d) => s + d.revenue, 0)) : "—"}</p>
            </div>
            <Link href="/admin/orders" className="text-xs font-semibold text-clay link-underline">Details</Link>
          </div>
          <div className="mt-6 h-[280px]">
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.daily} margin={{ left: -10, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#b5532a" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#b5532a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#14131110" />
                  <XAxis dataKey="date" tickFormatter={shortDay} tick={{ fontSize: 11, fill: "#6f6a62" }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => moneyCompact(v)} tick={{ fontSize: 11, fill: "#6f6a62" }} axisLine={false} tickLine={false} width={70} />
                  <Tooltip content={<ChartTip />} cursor={{ stroke: "#b5532a", strokeDasharray: 4 }} />
                  <Area type="monotone" dataKey="revenue" stroke="#b5532a" strokeWidth={2.5} fill="url(#rev)" animationDuration={1400} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="admin-card p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Orders by status</p>
          <div className="mt-5 space-y-4">
            {data && ["pending", "processing", "shipped", "completed", "cancelled"].map((s) => {
              const total = Object.values(data.ordersByStatus).reduce((a, b) => a + b, 0) || 1;
              const v = data.ordersByStatus[s] || 0;
              return (
                <div key={s}>
                  <div className="flex items-center justify-between text-sm"><StatusBadge status={s} /><span className="font-semibold">{v}</span></div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink/5">
                    <div className="h-full rounded-full transition-[width] duration-1000 ease-out-expo" style={{ width: `${(v / total) * 100}%`, background: STATUS_COLORS[s] }} />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-8 text-xs font-semibold uppercase tracking-wider text-muted">Inventory value by category</p>
          <div className="mt-3 h-[150px]">
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.byCategory} layout="vertical" margin={{ left: 0, right: 8 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10, fill: "#6f6a62" }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => money(v)} cursor={{ fill: "#14131108" }} />
                  <Bar dataKey="value" fill="#141311" radius={[0, 6, 6, 0]} barSize={10} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="admin-card p-6 xl:col-span-1">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted"><AlertTriangle className="h-4 w-4 text-amber-500" /> Low-stock watchlist</p>
            <Link href="/admin/inventory" className="text-xs font-semibold text-clay link-underline">Restock</Link>
          </div>
          <ul className="mt-4 divide-y divide-ink/6">
            {data?.lowStockItems?.map((p) => (
              <li key={p._id} className={`flex items-center gap-3 py-3 ${p.stock === 0 ? "" : ""}`}>
                <img src={p.images?.[0] || FALLBACK_IMG} alt="" className="h-10 w-10 rounded-lg object-cover" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.name}</p><p className="text-[11px] text-muted">Threshold {p.lowStockThreshold}</p></div>
                <StockPill stock={p.stock} threshold={p.lowStockThreshold} />
              </li>
            ))}
            {data && !data.lowStockItems.length && <li className="py-6 text-center text-sm text-muted">Everything is well stocked 🎉</li>}
          </ul>
        </div>

        <div className="admin-card p-6">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted"><Boxes className="h-4 w-4" /> Top sellers</p>
          <ul className="mt-4 space-y-3">
            {data?.topProducts?.map((p, i) => (
              <li key={p._id} className="flex items-center gap-3">
                <span className="w-5 font-display text-lg text-muted">{i + 1}</span>
                <img src={p.image || FALLBACK_IMG} alt="" className="h-10 w-10 rounded-lg object-cover" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.name}</p><p className="text-[11px] text-muted">{p.units} units</p></div>
                <span className="text-sm font-bold">{moneyCompact(p.revenue)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="admin-card p-6">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted"><ShoppingCart className="h-4 w-4" /> Recent orders</p>
            <Link href="/admin/orders" className="text-xs font-semibold text-clay link-underline">All</Link>
          </div>
          <ul className="mt-4 divide-y divide-ink/6">
            {data?.recentOrders?.map((o) => (
              <li key={o._id}>
                <Link href={`/admin/orders?open=${o._id}`} className="group flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 text-sm font-semibold">{o.orderNumber}<ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" /></p>
                    <p className="truncate text-[11px] text-muted">{o.channel === "online" ? `${o.customer?.name ?? o.customerName ?? "Customer"} · online` : o.user?.name ?? "—"} · {dateTime(o.createdAt)}</p>
                  </div>
                  <div className="text-right"><p className="text-sm font-bold">{money(o.total)}</p><StatusBadge status={o.status} /></div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl bg-ink px-3 py-2 text-xs text-canvas shadow-xl">
      <p className="font-semibold">{new Date(label).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</p>
      <p className="mt-1">{money(d.revenue)} · {d.orders} orders</p>
    </div>
  );
}
