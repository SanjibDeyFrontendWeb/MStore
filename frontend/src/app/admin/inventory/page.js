"use client";

import { useState } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Boxes, PackagePlus, PackageX } from "lucide-react";
import { useFetch } from "@/lib/useFetch";
import { PageHeader, Segmented, StatCard, TableShell, RowSkeleton } from "@/components/admin/kit";
import StockModal from "@/components/admin/StockModal";
import { Badge, EmptyState, ErrorState, Pagination } from "@/components/ui";
import { FALLBACK_IMG, cn, dateTime } from "@/lib/format";

const TYPE_TONE = { initial: "neutral", restock: "green", adjustment: "blue", sale: "clay", return: "violet" };

export default function InventoryPage() {
  const [page, setPage] = useState(1);
  const [mPage, setMPage] = useState(1);
  const [type, setType] = useState("all");
  const [stockFor, setStockFor] = useState(null);
  const low = useFetch("/dashboard/low-stock", { query: { page, limit: 12 } });
  const stats = useFetch("/dashboard/stats");
  const moves = useFetch("/stock-movements", { query: { page: mPage, limit: 10, ...(type !== "all" && { type }) } });

  const c = stats.data?.cards;

  return (
    <>
      <PageHeader title="Inventory" subtitle="Low-stock dashboard — products at or below their alert threshold are highlighted, emptiest first." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Units on hand" value={c?.unitsInStock ?? 0} icon={Boxes} tone="ink" />
        <StatCard label="Low stock" value={c?.lowStock ?? 0} icon={AlertTriangle} tone="amber" highlight={c?.lowStock > 0} delay={0.05} />
        <StatCard label="Out of stock" value={c?.outOfStock ?? 0} icon={PackageX} tone="red" delay={0.1} />
      </div>

      {low.error ? <ErrorState message={low.error.message} onRetry={low.reload} /> : (
        <div className="admin-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl">Needs attention</h2>
            <span className="text-xs text-muted">{low.data?.pagination?.total ?? 0} products</span>
          </div>
          {low.loading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-24" />)}</div>
          ) : !low.data.items.length ? (
            <EmptyState icon={Boxes} title="All stocked up" text="No product is at or below its low-stock threshold." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {low.data.items.map((p) => {
                const pct = Math.min(100, (p.stock / Math.max(p.lowStockThreshold, 1)) * 100);
                const out = p.stock === 0;
                return (
                  <div key={p._id} className={cn("group flex items-center gap-4 rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg", out ? "border-red-200 bg-red-50/60" : "border-amber-200 bg-amber-50/50")}>
                    <img src={p.images?.[0] || FALLBACK_IMG} alt="" className="h-14 w-14 rounded-xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{p.name}</p>
                      <p className="text-[11px] text-muted">{p.sku} · {p.category?.name}</p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
                        <div className={cn("h-full rounded-full", out ? "bg-red-500" : "bg-amber-500")} style={{ width: `${Math.max(pct, 4)}%` }} />
                      </div>
                      <p className={cn("mt-1 text-[11px] font-semibold", out ? "text-red-700" : "text-amber-700")}>{out ? "Out of stock" : `${p.stock} left`} · alert at {p.lowStockThreshold}</p>
                    </div>
                    <button onClick={() => setStockFor(p)} className="btn-primary btn-sm !px-3" title="Restock"><PackagePlus className="h-4 w-4" /></button>
                  </div>
                );
              })}
            </div>
          )}
          <Pagination className="mt-5" pagination={low.data?.pagination} onChange={setPage} />
        </div>
      )}

      <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl">Stock movement log</h2>
        <Segmented options={["all", "restock", "adjustment", "sale", "return", "initial"]} value={type} onChange={(t) => { setType(t); setMPage(1); }} />
      </div>
      {moves.error ? <ErrorState message={moves.error.message} onRetry={moves.reload} /> : (
        <TableShell footer={<Pagination pagination={moves.data?.pagination} onChange={setMPage} />}>
          <thead className="bg-paper"><tr><th className="table-head">When</th><th className="table-head">Product</th><th className="table-head">Type</th><th className="table-head">Change</th><th className="table-head">Stock after</th><th className="table-head">By</th><th className="table-head">Note / Order</th></tr></thead>
          <tbody>
            {moves.loading ? <RowSkeleton cols={7} rows={8} /> : moves.data.items.map((m) => (
              <tr key={m._id} className="border-t border-ink/5 hover:bg-paper">
                <td className="table-cell whitespace-nowrap text-xs text-muted">{dateTime(m.createdAt)}</td>
                <td className="table-cell"><div className="flex items-center gap-2"><img src={m.product?.images?.[0] || FALLBACK_IMG} alt="" className="h-8 w-8 rounded-lg object-cover" /><span className="text-sm font-medium">{m.product?.name ?? "Deleted product"}</span></div></td>
                <td className="table-cell"><Badge tone={TYPE_TONE[m.type]} className="capitalize">{m.type}</Badge></td>
                <td className="table-cell"><span className={cn("inline-flex items-center gap-1 font-bold", m.quantity > 0 ? "text-emerald-600" : "text-red-600")}>{m.quantity > 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}{m.quantity > 0 ? "+" : ""}{m.quantity}</span></td>
                <td className="table-cell font-semibold">{m.stockAfter}</td>
                <td className="table-cell text-sm">{m.by?.name ?? "—"}</td>
                <td className="table-cell max-w-[220px] truncate text-xs text-muted">{m.order?.orderNumber ?? m.note ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}

      {stockFor && <StockModal product={stockFor} onClose={() => setStockFor(null)} onSaved={(p) => { setStockFor(p); low.reload(); stats.reload(); moves.reload(); }} />}
    </>
  );
}
