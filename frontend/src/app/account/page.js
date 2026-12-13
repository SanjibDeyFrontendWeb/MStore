"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, IndianRupee, MapPin, Package, ShoppingBag, Truck } from "lucide-react";
import { PageHeader, StatCard } from "@/components/admin/kit";
import OrderTracker from "@/components/store/OrderTracker";
import InvoiceButton from "@/components/store/InvoiceButton";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/lib/useFetch";
import { CUSTOMER_STATUS } from "@/lib/india";
import { EmptyState, ErrorState, Skeleton, StatusBadge } from "@/components/ui";
import { FALLBACK_IMG, date, money } from "@/lib/format";

export default function AccountOverview() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch("/customer/summary");
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const s = data?.stats;
  const latestActive = data?.recent.find((o) => ["pending", "processing", "shipped"].includes(o.status));

  return (
    <>
      <PageHeader title={`${greeting}, ${user.name.split(" ")[0]}`} subtitle="Track your orders, download invoices and manage your details."
        actions={<Link href="/shop" className="btn-primary btn-sm"><ShoppingBag className="h-4 w-4" /> Shop now</Link>} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total orders" value={s?.orders ?? 0} icon={Package} tone="ink" hint={s ? `${s.units} items bought` : undefined} />
        <StatCard label="In progress" value={s?.active ?? 0} icon={Truck} tone="sky" hint="Placed, packed or shipped" delay={0.05} highlight={s?.active > 0} />
        <StatCard label="Delivered" value={s?.delivered ?? 0} icon={CheckCircle2} tone="moss" delay={0.1} />
        <StatCard label="Total spent" value={s?.spent ?? 0} format={money} icon={IndianRupee} tone="clay" hint="Excludes cancelled orders" delay={0.15} />
      </div>

      {loading ? <Skeleton className="h-64 rounded-2xl" /> : !data.recent.length ? (
        <div className="admin-card p-6">
          <EmptyState icon={ShoppingBag} title="No orders yet" text="When you place an order it will show up here, with live status and a downloadable invoice." action={<Link href="/shop" className="btn-primary">Start shopping</Link>} />
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div className="space-y-6">
            {latestActive && (
              <div className="admin-card p-5 sm:p-6">
                <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">Track your latest order</p>
                    <p className="mt-1 font-display text-2xl">{latestActive.orderNumber}</p>
                    <p className="text-xs text-muted">Placed {date(latestActive.createdAt)} · {money(latestActive.total)}</p>
                  </div>
                  <Link href={`/account/orders/${latestActive._id}`} className="btn-ghost btn-sm">Details <ArrowRight className="h-3.5 w-3.5" /></Link>
                </div>
                <OrderTracker order={latestActive} />
              </div>
            )}

            <div className="admin-card overflow-hidden">
              <div className="flex items-center justify-between p-5 pb-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Recent orders</p>
                <Link href="/account/orders" className="text-xs font-semibold link-underline">View all</Link>
              </div>
              <ul className="divide-y divide-ink/5">
                {data.recent.map((o) => (
                  <li key={o._id} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-paper">
                    <div className="flex -space-x-3">
                      {o.items.slice(0, 3).map((it, i) => <img key={i} src={it.image || FALLBACK_IMG} alt="" className="h-11 w-11 rounded-xl border-2 border-white bg-sand object-cover" />)}
                    </div>
                    <Link href={`/account/orders/${o._id}`} className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{o.orderNumber}</p>
                      <p className="truncate text-xs text-muted">{date(o.createdAt)} · {o.totalItems} item{o.totalItems === 1 ? "" : "s"}</p>
                    </Link>
                    <StatusBadge status={o.status} labels={CUSTOMER_STATUS} />
                    <p className="hidden w-24 text-right text-sm font-bold sm:block">{money(o.total)}</p>
                    <InvoiceButton variant="icon" path={`/customer/orders/${o._id}/invoice`} orderNumber={o.orderNumber} />
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-6">
            <div className="admin-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Account</p>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-muted">Name</dt><dd className="text-right font-medium">{user.name}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted">Email</dt><dd className="truncate text-right font-medium">{user.email}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted">Mobile</dt><dd className="text-right font-medium">{user.phone || "—"}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted">Member since</dt><dd className="text-right font-medium">{date(user.createdAt)}</dd></div>
              </dl>
              <Link href="/account/profile" className="btn-ghost btn-sm mt-4 -ml-3">Edit profile <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
            {data.lastAddress && (
              <div className="admin-card p-5">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><MapPin className="h-3.5 w-3.5" /> Last delivery address</p>
                <address className="mt-3 text-sm not-italic leading-relaxed">
                  <b>{data.lastAddress.fullName}</b><br />{data.lastAddress.line1}{data.lastAddress.line2 && <>, {data.lastAddress.line2}</>}<br />
                  {data.lastAddress.city}, {data.lastAddress.state} – {data.lastAddress.pincode}<br /><span className="text-muted">{data.lastAddress.phone}</span>
                </address>
                <p className="mt-3 text-xs text-muted">Pre-filled at checkout next time.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
