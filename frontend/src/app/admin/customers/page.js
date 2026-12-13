"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Eye, IndianRupee, Package, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useDebounced, useFetch } from "@/lib/useFetch";
import { IconButton, PageHeader, RowSkeleton, SearchInput, Segmented, StatCard, TableShell } from "@/components/admin/kit";
import { ConfirmDialog, EmptyState, ErrorState, Modal, Pagination, StatusBadge } from "@/components/ui";
import { date, dateTime, initials, money } from "@/lib/format";

const CUSTOMER_TONE = { active: "green", blocked: "red" };

/** Shoppers (customers collection) — read their order history, block / reactivate. */
export default function CustomersAdminPage() {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const [toToggle, setToToggle] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounced(search);
  const { data, loading, error, reload } = useFetch("/customers", { query: { status, search: q, page, limit: 10, sort: "-createdAt" } });

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPage(1), [status, q]);

  const counts = data?.statusCounts ?? {};
  const allCount = (counts.active ?? 0) + (counts.blocked ?? 0);

  const toggle = async () => {
    const next = toToggle.status === "blocked" ? "active" : "blocked";
    setBusy(true);
    try {
      const res = await api(`/customers/${toToggle._id}/status`, { method: "PATCH", body: { status: next } });
      toast.success(res.message);
      setToToggle(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Customers" subtitle="Shoppers who signed up on the online store, with their orders and lifetime spend." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Customers" value={allCount} icon={Users} tone="ink" />
        <StatCard label="Active" value={counts.active ?? 0} icon={CheckCircle2} tone="moss" delay={0.05} />
        <StatCard label="Blocked" value={counts.blocked ?? 0} icon={Ban} tone="red" delay={0.1} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, email, phone…" className="min-w-[240px] flex-1" />
        <Segmented options={["all", "active", "blocked"]} value={status} onChange={setStatus} counts={{ all: allCount, ...counts }} />
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <TableShell footer={<Pagination pagination={data?.pagination} onChange={setPage} />}>
          <thead className="bg-paper"><tr><th className="table-head">Customer</th><th className="table-head">Mobile</th><th className="table-head">Orders</th><th className="table-head">Spent</th><th className="table-head">Last order</th><th className="table-head">Status</th><th className="table-head text-right">Actions</th></tr></thead>
          <tbody>
            {loading ? <RowSkeleton cols={7} /> : !data.items.length ? (
              <tr><td colSpan={7}><EmptyState icon={UserRound} title="No customers found" text="Shoppers appear here once they create an account on the store." /></td></tr>
            ) : data.items.map((c) => (
              <tr key={c._id} onClick={() => setOpenId(c._id)} className="cursor-pointer border-t border-ink/5 transition-colors hover:bg-paper">
                <td className="table-cell">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sand text-xs font-bold">{initials(c.name)}</span>
                    <div className="min-w-0"><p className="truncate font-semibold">{c.name}</p><p className="truncate text-xs text-muted">{c.email}</p></div>
                  </div>
                </td>
                <td className="table-cell text-sm">{c.phone || "—"}</td>
                <td className="table-cell font-semibold">{c.orders}</td>
                <td className="table-cell font-bold">{money(c.spent)}</td>
                <td className="table-cell text-xs text-muted">{c.lastOrderAt ? dateTime(c.lastOrderAt) : "Never"}</td>
                <td className="table-cell"><StatusBadge status={c.status} map={CUSTOMER_TONE} /></td>
                <td className="table-cell" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end gap-1">
                    <IconButton icon={Eye} label="View" onClick={() => setOpenId(c._id)} />
                    {c.status === "blocked"
                      ? <IconButton icon={CheckCircle2} label="Reactivate" tone="success" onClick={() => setToToggle(c)} />
                      : <IconButton icon={Ban} label="Block" tone="danger" onClick={() => setToToggle(c)} />}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}

      {openId && <CustomerModal id={openId} onClose={() => setOpenId(null)} />}
      <ConfirmDialog
        open={!!toToggle} onClose={() => setToToggle(null)} onConfirm={toggle} loading={busy}
        tone={toToggle?.status === "blocked" ? "primary" : "danger"}
        title={toToggle?.status === "blocked" ? `Reactivate ${toToggle?.name}?` : `Block ${toToggle?.name}?`}
        text={toToggle?.status === "blocked" ? "They will be able to sign in and place orders again." : "They will be signed out everywhere and can’t sign in or place orders. Their order history is kept."}
        confirmLabel={toToggle?.status === "blocked" ? "Reactivate" : "Block customer"}
      />
    </>
  );
}

function CustomerModal({ id, onClose }) {
  const router = useRouter();
  const { data, loading, error } = useFetch(`/customers/${id}`);
  const c = data?.customer;
  return (
    <Modal open onClose={onClose} size="lg" title={c?.name ?? "Customer"} subtitle={c ? `${c.email} · joined ${date(c.createdAt)}` : undefined}>
      {error ? <ErrorState message={error.message} /> : loading ? <div className="skeleton h-72" /> : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Mini icon={Package} label="Orders" value={data.stats.orders} />
            <Mini icon={IndianRupee} label="Spent" value={money(data.stats.spent)} />
            <Mini icon={UserRound} label="Status" value={<StatusBadge status={c.status} map={CUSTOMER_TONE} />} />
          </div>
          <dl className="grid gap-3 rounded-2xl bg-paper p-4 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-muted">Mobile</dt><dd className="font-medium">{c.phone || "—"}</dd></div>
            <div><dt className="text-xs text-muted">Last sign-in</dt><dd className="font-medium">{c.lastLoginAt ? dateTime(c.lastLoginAt) : "Never"}</dd></div>
          </dl>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Recent orders</p>
            {!data.orders.length ? <p className="text-sm text-muted">No orders yet.</p> : (
              <ul className="divide-y divide-ink/6 rounded-2xl border border-ink/8">
                {data.orders.map((o) => (
                  <li key={o._id}>
                    <button onClick={() => router.push(`/admin/orders?open=${o._id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-paper">
                      <span className="flex-1"><b>{o.orderNumber}</b><span className="block text-xs text-muted">{dateTime(o.createdAt)} · {o.totalItems} items · {o.payment?.method === "card" ? "Card" : "COD"}</span></span>
                      <StatusBadge status={o.status} />
                      <span className="w-24 text-right font-bold">{money(o.total)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Mini({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-ink/8 p-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><Icon className="h-3.5 w-3.5" /> {label}</p>
      <div className="mt-2 font-display text-2xl">{value}</div>
    </div>
  );
}
