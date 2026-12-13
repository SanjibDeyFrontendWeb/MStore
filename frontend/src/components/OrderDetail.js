"use client";

import Link from "next/link";
import { CheckCircle2, Circle, Clock, Truck, XCircle } from "lucide-react";
import { Badge, StatusBadge } from "@/components/ui";
import InvoiceButton from "@/components/store/InvoiceButton";
import { PAYMENT_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/india";
import { FALLBACK_IMG, dateTime, money } from "@/lib/format";

const ICON = { pending: Clock, processing: Circle, shipped: Truck, completed: CheckCircle2, cancelled: XCircle };
const COLOR = { pending: "text-amber-600 bg-amber-50", processing: "text-sky-600 bg-sky-50", shipped: "text-violet-600 bg-violet-50", completed: "text-emerald-600 bg-emerald-50", cancelled: "text-red-600 bg-red-50" };

/** invoicePath: optional API path for the PDF invoice ("/orders/:id/invoice"). */
export default function OrderDetail({ order, showCustomer = false, linkProducts = true, invoicePath }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <ul className="divide-y divide-ink/8 rounded-3xl border border-ink/8 bg-white">
          {order.items.map((it, i) => {
            const slug = it.product?.slug;
            const Wrap = linkProducts && slug ? Link : "div";
            return (
              <li key={i} className="flex items-center gap-4 p-4 sm:p-5">
                <Wrap href={slug ? `/products/${slug}` : undefined} className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-sand">
                  <img src={it.image || FALLBACK_IMG} alt={it.name} className="h-full w-full object-cover" />
                </Wrap>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{it.name}</p>
                  <p className="text-xs text-muted">SKU {it.sku} · {money(it.price)} × {it.quantity}</p>
                  {!it.product && <p className="text-[11px] text-amber-700">Product since removed from catalogue</p>}
                </div>
                <p className="font-bold">{money(it.subtotal)}</p>
              </li>
            );
          })}
        </ul>
        <dl className="mt-5 space-y-2 rounded-3xl bg-sand/60 p-5 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Units</dt><dd className="font-semibold">{order.totalItems}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-semibold">{money(order.subtotal)}</dd></div>
          {order.channel === "online" && <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd className="font-semibold">{order.shippingFee ? money(order.shippingFee) : "Free"}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Tax</dt><dd className="font-semibold">{money(order.tax)}</dd></div>
          <div className="flex items-baseline justify-between border-t border-ink/10 pt-3"><dt className="font-semibold">Total</dt><dd className="font-display text-3xl">{money(order.total)}</dd></div>
        </dl>
      </div>

      <div className="space-y-6">
        <div className="rounded-3xl border border-ink/8 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Details</p>
            {invoicePath && <InvoiceButton path={invoicePath} orderNumber={order.orderNumber} className="btn-sm !px-3 !py-1.5" label="Invoice" />}
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted">Status</dt><dd><StatusBadge status={order.status} /></dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Placed</dt><dd className="font-medium">{dateTime(order.createdAt)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Channel</dt><dd><Badge tone={order.channel === "online" ? "violet" : "neutral"}>{order.channel === "online" ? "Online store" : "Staff order"}</Badge></dd></div>
            {showCustomer && order.customer && <div className="flex justify-between gap-4"><dt className="text-muted">Customer</dt><dd className="text-right font-medium">{order.customer.name}<br /><span className="text-xs text-muted">{order.customer.email}</span>{order.customer.phone && <><br /><span className="text-xs text-muted">{order.customer.phone}</span></>}</dd></div>}
            {order.payment && <div className="flex justify-between gap-4"><dt className="text-muted">Payment</dt><dd className="text-right font-medium">{PAYMENT_LABEL[order.payment.method]}{order.payment.cardLast4 && <> · {order.payment.cardBrand} ···· {order.payment.cardLast4}</>}<br /><span className="text-xs text-muted">{PAYMENT_STATUS_LABEL[order.payment.status]}{order.payment.transactionId ? ` · ${order.payment.transactionId}` : ""}</span></dd></div>}
            {showCustomer && order.user && <div className="flex justify-between gap-4"><dt className="text-muted">Staff</dt><dd className="text-right font-medium">{order.user.name}<br /><span className="text-xs text-muted">{order.user.email}</span></dd></div>}
            {order.customerName && order.channel !== "online" && <div className="flex justify-between gap-4"><dt className="text-muted">Customer</dt><dd className="font-medium">{order.customerName}</dd></div>}
            {order.note && <div><dt className="text-muted">Note</dt><dd className="mt-1 rounded-xl bg-paper p-3 text-ink/80">{order.note}</dd></div>}
          </dl>
        </div>

        {order.shippingAddress && (
          <div className="grid gap-4 rounded-3xl border border-ink/8 bg-white p-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Address title="Ship to" a={order.shippingAddress} />
            <Address title="Bill to" a={order.billingAddress || order.shippingAddress} />
          </div>
        )}

        <div className="rounded-3xl border border-ink/8 bg-white p-5">
          <p className="eyebrow">Timeline</p>
          <ol className="relative mt-5 space-y-5 before:absolute before:left-[15px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-ink/10">
            {order.statusHistory?.map((h, i) => {
              const Icon = ICON[h.status] || Circle;
              return (
                <li key={i} className="relative flex gap-3">
                  <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ${COLOR[h.status]}`}><Icon className="h-4 w-4" /></span>
                  <div className="text-sm">
                    <p className="font-semibold capitalize">{h.status}</p>
                    <p className="text-xs text-muted">{dateTime(h.at)}{h.by?.name ? ` · ${h.by.name}` : order.channel === "online" ? " · Customer" : ""}</p>
                    {h.note && <p className="mt-0.5 text-xs text-ink/70">{h.note}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}

function Address({ title, a }) {
  return (
    <div>
      <p className="eyebrow">{title}</p>
      <address className="mt-2 text-sm not-italic leading-relaxed">
        <b>{a.fullName}</b><br />{a.line1}{a.line2 && <><br />{a.line2}</>}{a.landmark && <><br />Near {a.landmark}</>}<br />{a.city}, {a.state} – {a.pincode}<br /><span className="text-muted">{a.phone}</span>
      </address>
    </div>
  );
}
