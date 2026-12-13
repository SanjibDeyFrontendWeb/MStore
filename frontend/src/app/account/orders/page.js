"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Package } from "lucide-react";
import { IconButton, PageHeader, RowSkeleton, SearchInput, Segmented, TableShell } from "@/components/admin/kit";
import InvoiceButton from "@/components/store/InvoiceButton";
import { useDebounced, useFetch } from "@/lib/useFetch";
import { CUSTOMER_STATUS, PAYMENT_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/india";
import { EmptyState, ErrorState, Pagination, StatusBadge } from "@/components/ui";
import { FALLBACK_IMG, dateTime, money } from "@/lib/format";

const FILTERS = [["all", "All"], ["active", "In progress"], ["completed", "Delivered"], ["cancelled", "Cancelled"]];

export default function MyOrdersPage() {
  const router = useRouter();
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const { data, loading, error, reload } = useFetch("/customer/orders", { query: { status, search: q, sort, page, limit: 10 } });

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPage(1), [status, q, sort]);

  return (
    <>
      <PageHeader title="My orders" subtitle="Every order you’ve placed — open one to track it, or grab its invoice." />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search order # or product…" className="min-w-[220px] flex-1" />
        <Segmented options={FILTERS} value={status} onChange={setStatus} />
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="field !w-auto !rounded-xl !bg-white !py-2.5 text-sm" aria-label="Sort orders">
          <option value="-createdAt">Newest first</option><option value="createdAt">Oldest first</option><option value="-total">Highest total</option>
        </select>
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <TableShell footer={<Pagination pagination={data?.pagination} onChange={setPage} />}>
          <thead className="bg-paper"><tr><th className="table-head">Order</th><th className="table-head">Items</th><th className="table-head">Total</th><th className="table-head">Payment</th><th className="table-head">Status</th><th className="table-head text-right">Actions</th></tr></thead>
          <tbody>
            {loading ? <RowSkeleton cols={6} rows={5} /> : !data.items.length ? (
              <tr><td colSpan={6}><EmptyState icon={Package} title={status === "all" && !q ? "No orders yet" : "No matching orders"} text={status === "all" && !q ? "Your orders will appear here once you check out." : "Try another filter or search."} action={status === "all" && !q ? <Link href="/shop" className="btn-primary">Start shopping</Link> : undefined} /></td></tr>
            ) : data.items.map((o) => (
              <tr key={o._id} onClick={() => router.push(`/account/orders/${o._id}`)} className="cursor-pointer border-t border-ink/5 transition-colors hover:bg-paper">
                <td className="table-cell"><p className="font-semibold">{o.orderNumber}</p><p className="text-xs text-muted">{dateTime(o.createdAt)}</p></td>
                <td className="table-cell">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-3">{o.items.slice(0, 3).map((it, i) => <img key={i} src={it.image || FALLBACK_IMG} alt="" className="h-10 w-10 rounded-lg border-2 border-white bg-sand object-cover" />)}</div>
                    <span className="max-w-[220px] truncate text-sm text-ink/75">{o.items[0]?.name}{o.items.length > 1 ? ` +${o.items.length - 1} more` : ""}</span>
                  </div>
                </td>
                <td className="table-cell font-bold">{money(o.total)}</td>
                <td className="table-cell text-sm"><p>{PAYMENT_LABEL[o.payment?.method] ?? "—"}</p><p className="text-xs text-muted">{PAYMENT_STATUS_LABEL[o.payment?.status] ?? ""}</p></td>
                <td className="table-cell"><StatusBadge status={o.status} labels={CUSTOMER_STATUS} /></td>
                <td className="table-cell" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <InvoiceButton variant="icon" path={`/customer/orders/${o._id}/invoice`} orderNumber={o.orderNumber} />
                    <IconButton icon={Eye} label="View order" onClick={() => router.push(`/account/orders/${o._id}`)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}
    </>
  );
}
