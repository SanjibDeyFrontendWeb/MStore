"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Eye, IndianRupee, Package, Receipt, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useDebounced, useFetch } from "@/lib/useFetch";
import { IconButton, PageHeader, RowSkeleton, SearchInput, Segmented, StatCard, TableShell } from "@/components/admin/kit";
import OrderDetail from "@/components/OrderDetail";
import { Badge, Button, EmptyState, ErrorState, Field, Input, Modal, Pagination, StatusBadge } from "@/components/ui";
import { cn, dateTime, daysAgoISO, money, moneyCompact, shortDay, todayISO } from "@/lib/format";

const PRESETS = [["today", "Today", 0], ["7d", "7 days", 6], ["30d", "30 days", 29], ["all", "All time", null]];
// mirrors TRANSITIONS in the API; "completed" reads as Delivered for online orders
const NEXT = { pending: ["processing", "shipped", "completed", "cancelled"], processing: ["shipped", "completed", "cancelled"], shipped: ["completed"], completed: [], cancelled: [] };

export default function OrdersAdminPage() {
  return <Suspense fallback={null}><OrdersAdmin /></Suspense>;
}

function OrdersAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const [preset, setPreset] = useState("7d");
  const [from, setFrom] = useState(daysAgoISO(6));
  const [to, setTo] = useState(todayISO());
  const [status, setStatus] = useState("all");
  const [channel, setChannel] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const q = useDebounced(search);

  const range = { from, to };
  const { data, loading, error, reload } = useFetch("/orders", { query: { ...range, status, channel, search: q, sort, page, limit: 10 } });
  const daily = useFetch("/orders/revenue/daily", { query: from ? range : { days: 30 } });

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPage(1), [from, to, status, channel, q, sort]);
  useEffect(() => {
    const id = params.get("open");
    if (id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpenId(id);
      router.replace("/admin/orders");
    }
  }, [params, router]);

  const applyPreset = (key) => {
    setPreset(key);
    const p = PRESETS.find((x) => x[0] === key);
    if (p[2] === null) { setFrom(""); setTo(""); }
    else { setFrom(daysAgoISO(p[2])); setTo(todayISO()); }
  };

  const s = data?.summary;
  const todayRow = daily.data?.items?.find((d) => d.date === todayISO());

  return (
    <>
      <PageHeader title="Orders" subtitle="Online store and team orders, with date filters and daily revenue totals." />

      <div className="admin-card mb-6 flex flex-wrap items-end gap-3 p-4">
        <div>
          <p className="field-label">Date range</p>
          <Segmented options={PRESETS.map(([k, l]) => [k, l])} value={preset} onChange={applyPreset} />
        </div>
        <Field label="From" className="w-[160px]"><Input type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPreset("custom"); }} className="!rounded-xl !py-2" /></Field>
        <Field label="To" className="w-[160px]"><Input type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPreset("custom"); }} className="!rounded-xl !py-2" /></Field>
        {(from || to) && <button onClick={() => applyPreset("all")} className="btn-ghost btn-sm"><X className="h-3.5 w-3.5" /> Clear dates</button>}
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue in range" value={s?.revenue ?? 0} format={money} icon={IndianRupee} tone="ink" hint="Excludes cancelled orders" />
        <StatCard label="Orders in range" value={s?.orders ?? 0} icon={Receipt} tone="sky" delay={0.05} />
        <StatCard label="Units sold" value={s?.units ?? 0} icon={Package} tone="moss" delay={0.1} />
        <StatCard label="Today’s revenue" value={todayRow?.revenue ?? 0} format={money} icon={CalendarDays} tone="clay" hint={`${todayRow?.orders ?? 0} orders today`} delay={0.15} />
      </div>

      <div className="admin-card mb-6 p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Daily revenue total</p>
          <p className="text-sm font-semibold">{money(daily.data?.totalRevenue)}</p>
        </div>
        <div className="mt-4 h-[200px]">
          {daily.data && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily.data.items} margin={{ left: -10, right: 4 }}>
                <CartesianGrid vertical={false} stroke="#14131110" />
                <XAxis dataKey="date" tickFormatter={shortDay} tick={{ fontSize: 10, fill: "#6f6a62" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis tickFormatter={moneyCompact} tick={{ fontSize: 10, fill: "#6f6a62" }} axisLine={false} tickLine={false} width={64} />
                <Tooltip cursor={{ fill: "#b5532a14" }} formatter={(v, n) => (n === "revenue" ? [money(v), "Revenue"] : [v, n])} labelFormatter={(l) => new Date(l).toDateString()} />
                <Bar dataKey="revenue" fill="#b5532a" radius={[6, 6, 0, 0]} maxBarSize={36} animationDuration={1000} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search order #, customer, product…" className="min-w-[240px] flex-1" />
        <Segmented options={[["all", "All channels"], ["online", "Online"], ["staff", "Staff"]]} value={channel} onChange={setChannel} />
        <Segmented options={["all", "pending", "processing", "shipped", "completed", "cancelled"]} value={status} onChange={setStatus} />
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="field !w-auto !rounded-xl !bg-white !py-2.5 text-sm">
          <option value="-createdAt">Newest</option><option value="createdAt">Oldest</option><option value="-total">Highest total</option><option value="total">Lowest total</option>
        </select>
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <TableShell footer={<Pagination pagination={data?.pagination} onChange={setPage} />}>
          <thead className="bg-paper"><tr><th className="table-head">Order</th><th className="table-head">Placed by</th><th className="table-head">Items</th><th className="table-head">Total</th><th className="table-head">Status</th><th className="table-head">Date</th><th className="table-head text-right">Action</th></tr></thead>
          <tbody>
            {loading ? <RowSkeleton cols={7} /> : !data.items.length ? (
              <tr><td colSpan={7}><EmptyState icon={Receipt} title="No orders in this range" text="Try a wider date range or a different status." /></td></tr>
            ) : data.items.map((o) => (
              <tr key={o._id} onClick={() => setOpenId(o._id)} className="group cursor-pointer border-t border-ink/5 transition-colors hover:bg-paper">
                <td className="table-cell"><p className="font-semibold">{o.orderNumber}</p>{o.payment ? <p className="text-xs text-muted">{o.payment.method === "cod" ? "Cash on Delivery" : "Card"} · {o.payment.status}</p> : o.customerName && <p className="text-xs text-muted">{o.customerName}</p>}</td>
                <td className="table-cell">
                  {o.channel === "online" ? (
                    <><p className="flex items-center gap-2 text-sm font-medium">{o.customer?.name ?? o.customerName ?? "Deleted customer"} <Badge tone="violet">Online</Badge></p><p className="text-xs text-muted">{o.shippingAddress ? `${o.shippingAddress.city}, ${o.shippingAddress.state}` : o.customer?.email}</p></>
                  ) : (
                    <><p className="text-sm font-medium">{o.user?.name ?? "Deleted user"}</p><p className="text-xs text-muted">{o.user?.email}</p></>
                  )}
                </td>
                <td className="table-cell text-sm text-ink/75">{o.items.length} line{o.items.length > 1 ? "s" : ""} · {o.totalItems} units</td>
                <td className="table-cell font-bold">{money(o.total)}</td>
                <td className="table-cell"><StatusBadge status={o.status} /></td>
                <td className="table-cell whitespace-nowrap text-xs text-muted">{dateTime(o.createdAt)}</td>
                <td className="table-cell"><div className="flex justify-end"><IconButton icon={Eye} label="Open" onClick={() => setOpenId(o._id)} /></div></td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}

      {openId && <OrderModal id={openId} onClose={() => setOpenId(null)} onChanged={() => { reload(); daily.reload(); }} />}
    </>
  );
}

function OrderModal({ id, onClose, onChanged }) {
  const { data, loading, error, setData } = useFetch(`/orders/${id}`);
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState("");

  const change = async (status) => {
    setBusy(status);
    try {
      const res = await api(`/orders/${id}/status`, { method: "PATCH", body: { status, ...(note.trim() && { note: note.trim() }) } });
      setData(res.data);
      setNote("");
      toast.success(status === "cancelled" ? "Order cancelled — stock restored" : res.message);
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };

  const order = data?.order;
  const actions = order ? NEXT[order.status] : [];

  return (
    <Modal open onClose={onClose} size="xl" title={order?.orderNumber ?? "Order"} subtitle={order ? `Placed ${dateTime(order.createdAt)}` : undefined}
      footer={actions.length > 0 && (
        <div className="flex w-full flex-wrap items-center gap-2">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note for the timeline" className="!py-2.5 sm:max-w-xs" maxLength={200} />
          <div className="ml-auto flex flex-wrap gap-2">
            {actions.map((a) => (
              <Button key={a} size="sm" loading={busy === a} disabled={!!busy} variant={a === "cancelled" ? "danger" : a === "completed" ? "clay" : "primary"} className={cn("capitalize")} onClick={() => change(a)}>
                {a === "cancelled" ? "Cancel & restock" : a === "completed" && order.channel === "online" ? "Mark delivered" : `Mark ${a}`}
              </Button>
            ))}
          </div>
        </div>
      )}>
      {error ? <ErrorState message={error.message} /> : loading ? <div className="skeleton h-80" /> : <OrderDetail order={order} showCustomer linkProducts={false} invoicePath={`/orders/${order._id}/invoice`} />}
    </Modal>
  );
}
