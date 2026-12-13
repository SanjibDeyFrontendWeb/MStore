"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CreditCard, MapPin, Receipt, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import OrderTracker from "@/components/store/OrderTracker";
import InvoiceButton from "@/components/store/InvoiceButton";
import { useCart } from "@/context/CartContext";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { CUSTOMER_STATUS, PAYMENT_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/india";
import { Button, ConfirmDialog, ErrorState, Skeleton, StatusBadge } from "@/components/ui";
import { FALLBACK_IMG, dateTime, money } from "@/lib/format";

export default function MyOrderPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data, loading, error, reload, setData } = useFetch(`/customer/orders/${id}`);
  const { add } = useCart();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (loading || !data) return <Skeleton className="h-[600px] rounded-2xl" />;

  const o = data.order;

  const cancel = async () => {
    setBusy(true);
    try {
      const res = await api(`/customer/orders/${o._id}/cancel`, { method: "PATCH" });
      setData(res.data);
      toast.success(res.message);
      setConfirm(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const buyAgain = () => {
    let added = 0;
    for (const it of o.items) {
      if (it.product && it.product.status === "active" && it.product.stock > 0) {
        add({ ...it.product, price: it.product.price ?? it.price }, Math.min(it.quantity, it.product.stock), { silent: true, openDrawer: false });
        added++;
      }
    }
    if (added) toast.success(`${added} item${added > 1 ? "s" : ""} added to your cart`, { action: { label: "View cart", onClick: () => router.push("/cart") } });
    else toast.error("These products are no longer available");
  };

  return (
    <>
      <Link href="/account/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-ink"><ArrowLeft className="h-4 w-4" /> All orders</Link>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-3"><h1 className="font-display text-4xl leading-none sm:text-5xl">{o.orderNumber}</h1><StatusBadge status={o.status} labels={CUSTOMER_STATUS} /></div>
          <p className="mt-2 text-sm text-muted">Placed {dateTime(o.createdAt)} · {o.totalItems} item{o.totalItems === 1 ? "" : "s"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <InvoiceButton path={`/customer/orders/${o._id}/invoice`} orderNumber={o.orderNumber} className="btn-sm" />
          <button onClick={buyAgain} className="btn-ghost btn-sm border border-ink/15 bg-white"><RotateCcw className="h-4 w-4" /> Buy again</button>
          {o.status === "pending" && <Button variant="danger" size="sm" onClick={() => setConfirm(true)}><XCircle className="h-4 w-4" /> Cancel order</Button>}
        </div>
      </div>

      <div className="admin-card mb-6 p-5 sm:p-7">
        <p className="mb-6 text-xs font-semibold uppercase tracking-wider text-muted">Order status</p>
        <OrderTracker order={o} />
        {o.status === "pending" && <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900">You can cancel this order until we start packing it.</p>}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <div className="admin-card overflow-hidden">
            <p className="p-5 pb-2 text-xs font-semibold uppercase tracking-wider text-muted">Items</p>
            <ul className="divide-y divide-ink/5">
              {o.items.map((it, i) => (
                <li key={i} className="flex items-center gap-4 px-5 py-4">
                  {it.product?.slug ? (
                    <Link href={`/products/${it.product.slug}`} className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-sand"><img src={it.image || FALLBACK_IMG} alt={it.name} className="h-full w-full object-cover" /></Link>
                  ) : <img src={it.image || FALLBACK_IMG} alt={it.name} className="h-16 w-14 shrink-0 rounded-xl bg-sand object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{it.name}</p>
                    <p className="text-xs text-muted">SKU {it.sku} · {money(it.price)} × {it.quantity}</p>
                  </div>
                  <p className="font-bold">{money(it.subtotal)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-ink/6 bg-paper p-5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-semibold">{money(o.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd className="font-semibold">{o.shippingFee ? money(o.shippingFee) : "Free"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">GST</dt><dd className="font-semibold">Included</dd></div>
              <div className="flex items-baseline justify-between border-t border-ink/10 pt-3"><dt className="font-semibold">Total</dt><dd className="font-display text-3xl">{money(o.total)}</dd></div>
            </dl>
          </div>

          <div className="admin-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">History</p>
            <ol className="mt-4 space-y-3 text-sm">
              {[...o.statusHistory].reverse().map((h, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-clay" />
                  <div><p className="font-semibold">{CUSTOMER_STATUS[h.status]}</p><p className="text-xs text-muted">{dateTime(h.at)}{h.note ? ` · ${h.note}` : ""}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="space-y-6">
          <AddressCard title="Shipping address" icon={MapPin} a={o.shippingAddress} />
          <AddressCard title="Billing address" icon={Receipt} a={o.billingAddress} />
          <div className="admin-card p-5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><CreditCard className="h-3.5 w-3.5" /> Payment</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted">Method</dt><dd className="font-medium">{PAYMENT_LABEL[o.payment?.method]}</dd></div>
              {o.payment?.cardLast4 && <div className="flex justify-between gap-4"><dt className="text-muted">Card</dt><dd className="font-medium">{o.payment.cardBrand} ···· {o.payment.cardLast4}</dd></div>}
              <div className="flex justify-between gap-4"><dt className="text-muted">Status</dt><dd className="font-medium">{PAYMENT_STATUS_LABEL[o.payment?.status]}</dd></div>
              {o.payment?.transactionId && <div className="flex justify-between gap-4"><dt className="text-muted">Reference</dt><dd className="font-mono text-xs">{o.payment.transactionId}</dd></div>}
            </dl>
          </div>
          {o.note && <div className="admin-card p-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted">Delivery note</p><p className="mt-2 text-sm">{o.note}</p></div>}
        </div>
      </div>

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={cancel} loading={busy} title="Cancel this order?" confirmLabel="Yes, cancel order"
        text={o.payment?.status === "paid" ? "Your card payment will be refunded and the items go back on the shelf." : "The items go back on the shelf. This can’t be undone."} />
    </>
  );
}

function AddressCard({ title, icon: Icon, a }) {
  if (!a) return null;
  return (
    <div className="admin-card p-5">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><Icon className="h-3.5 w-3.5" /> {title}</p>
      <address className="mt-3 text-sm not-italic leading-relaxed">
        <b>{a.fullName}</b><br />{a.line1}{a.line2 && <><br />{a.line2}</>}{a.landmark && <><br />Near {a.landmark}</>}<br />{a.city}, {a.state} – {a.pincode}<br /><span className="text-muted">{a.phone}</span>
      </address>
    </div>
  );
}
