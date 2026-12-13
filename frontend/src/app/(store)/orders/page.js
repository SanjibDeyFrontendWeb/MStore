"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Package } from "lucide-react";
import RequireAuth from "@/components/RequireAuth";
import { useFetch } from "@/lib/useFetch";
import { EmptyState, ErrorState, Pagination, Skeleton, StatusBadge } from "@/components/ui";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { FALLBACK_IMG, cn, dateTime, money } from "@/lib/format";

const TABS = ["all", "pending", "processing", "completed", "cancelled"];

export default function OrdersPage() {
  return <RequireAuth><MyOrders /></RequireAuth>;
}

function MyOrders() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch("/orders", { query: { status, page, limit: 8 } });

  return (
    <div className="container-full pt-36 sm:pt-44">
      <Reveal className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Order history</p>
          <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">My <span className="italic text-clay">orders</span></h1>
        </div>
        {data?.summary && (
          <div className="flex gap-8">
            <div><p className="font-display text-3xl">{data.summary.orders}</p><p className="text-xs text-muted">orders</p></div>
            <div><p className="font-display text-3xl">{money(data.summary.revenue)}</p><p className="text-xs text-muted">total value</p></div>
          </div>
        )}
      </Reveal>

      <div className="mt-10 flex gap-1 overflow-x-auto border-b border-ink/10 scrollbar-none">
        {TABS.map((t) => (
          <button key={t} onClick={() => { setStatus(t); setPage(1); }} className={cn("relative whitespace-nowrap px-4 py-3 text-sm font-semibold capitalize transition", status === t ? "text-ink" : "text-muted hover:text-ink")}>
            {t}
            {status === t && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-clay" />}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? (
          <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 !rounded-3xl" />)}</div>
        ) : !data.items.length ? (
          <EmptyState icon={Package} title="No orders yet" text="Orders you place will appear here with their totals and status." action={<Link href="/shop" className="btn-primary">Browse products</Link>} />
        ) : (
          <Stagger className="space-y-4" stagger={0.06}>
            {data.items.map((o) => (
              <StaggerItem key={o._id}>
                <Link href={`/orders/${o._id}`} className="group flex flex-col gap-5 rounded-3xl border border-ink/8 bg-paper p-5 transition-all duration-500 hover:-translate-y-0.5 hover:border-ink/20 hover:shadow-xl sm:flex-row sm:items-center sm:p-6">
                  <div className="flex -space-x-4">
                    {o.items.slice(0, 3).map((it, i) => (
                      <div key={i} className="h-16 w-16 overflow-hidden rounded-2xl border-4 border-paper bg-sand transition-transform duration-500 group-hover:translate-x-1" style={{ transitionDelay: `${i * 40}ms` }}>
                        <img src={it.image || FALLBACK_IMG} alt="" className="h-full w-full object-cover" />
                      </div>
                    ))}
                    {o.items.length > 3 && <div className="grid h-16 w-16 place-items-center rounded-2xl border-4 border-paper bg-ink text-xs font-bold text-canvas">+{o.items.length - 3}</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{o.orderNumber}</p><StatusBadge status={o.status} /></div>
                    <p className="mt-1 truncate text-sm text-muted">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(" · ")}</p>
                    <p className="mt-1 text-xs text-muted">{dateTime(o.createdAt)} · {o.totalItems} units</p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <p className="font-display text-2xl">{money(o.total)}</p>
                    <span className="grid h-10 w-10 place-items-center rounded-full border border-ink/10 transition-all duration-300 group-hover:rotate-45 group-hover:bg-ink group-hover:text-canvas"><ArrowUpRight className="h-4 w-4" /></span>
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        )}
        <Pagination className="mt-10" pagination={data?.pagination} onChange={setPage} />
      </div>
    </div>
  );
}
