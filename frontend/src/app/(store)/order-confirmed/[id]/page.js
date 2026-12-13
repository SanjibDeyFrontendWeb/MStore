"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Check, CreditCard, MapPin, PackageCheck, Truck } from "lucide-react";
import RequireAuth from "@/components/RequireAuth";
import InvoiceButton from "@/components/store/InvoiceButton";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/lib/useFetch";
import { PAYMENT_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/india";
import { ErrorState, Skeleton } from "@/components/ui";
import { FALLBACK_IMG, money } from "@/lib/format";

export default function OrderConfirmedPage() {
  return <RequireAuth audience="customer"><Confirmed /></RequireAuth>;
}

/** Delivery window: 3–6 days from the order, skipping nothing fancy — a friendly estimate. */
const eta = (d) => {
  const from = new Date(d); from.setDate(from.getDate() + 3);
  const to = new Date(d); to.setDate(to.getDate() + 6);
  const f = (x) => x.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  return `${f(from)} – ${f(to)}`;
};

function Confirmed() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(`/customer/orders/${id}`);
  const order = data?.order;

  if (error) return <div className="container-x pt-44"><ErrorState message={error.message} onRetry={reload} /></div>;
  if (loading || !order) return <div className="container-x pt-44"><Skeleton className="mx-auto h-[520px] max-w-4xl rounded-3xl" /></div>;

  const a = order.shippingAddress;
  const pay = order.payment;

  return (
    <div className="container-x pb-8 pt-36 sm:pt-44">
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-moss text-white shadow-[0_20px_50px_-20px_rgba(60,90,60,0.8)]">
            <motion.span initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 }}><Check className="h-11 w-11" strokeWidth={3} /></motion.span>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.7 }}>
            <p className="eyebrow mt-8">Order confirmed</p>
            <h1 className="mt-3 font-display text-5xl leading-none sm:text-7xl">Thank you, <span className="italic text-clay">{user.name.split(" ")[0]}</span>!</h1>
            <p className="mx-auto mt-4 max-w-xl text-muted">
              Your order <b className="text-ink">{order.orderNumber}</b> has been placed. We’ve saved everything in your account, and you can download the invoice any time.
            </p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="mt-8 flex flex-wrap justify-center gap-3">
            <InvoiceButton path={`/customer/orders/${order._id}/invoice`} orderNumber={order.orderNumber} />
            <Link href={`/account/orders/${order._id}`} className="btn-primary">Track order <ArrowRight className="h-4 w-4" /></Link>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.7 }} className="mt-14 grid gap-4 sm:grid-cols-3">
          <Info icon={PackageCheck} label="Order total" value={money(order.total)} sub={`${order.totalItems} item${order.totalItems === 1 ? "" : "s"}${order.shippingFee ? ` · incl. ${money(order.shippingFee)} shipping` : " · free shipping"}`} />
          <Info icon={CreditCard} label="Payment" value={PAYMENT_LABEL[pay.method]} sub={pay.cardLast4 ? `${pay.cardBrand} ···· ${pay.cardLast4} · ${PAYMENT_STATUS_LABEL[pay.status]}` : `${PAYMENT_STATUS_LABEL[pay.status]} · ${money(order.total)}`} />
          <Info icon={Truck} label="Estimated delivery" value={eta(order.createdAt)} sub="We’ll update the status as it moves" />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.7 }} className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]">
          <div className="rounded-3xl border border-ink/8 bg-white p-5 sm:p-6">
            <p className="eyebrow">Items</p>
            <ul className="mt-4 divide-y divide-ink/6">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-center gap-3 py-3">
                  <img src={it.image || FALLBACK_IMG} alt="" className="h-14 w-12 shrink-0 rounded-xl bg-sand object-cover" />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{it.name}</p><p className="text-xs text-muted">{money(it.price)} × {it.quantity}</p></div>
                  <p className="text-sm font-bold">{money(it.subtotal)}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-ink/8 bg-white p-5 sm:p-6">
            <p className="eyebrow flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Delivering to</p>
            <address className="mt-4 text-sm not-italic leading-relaxed">
              <b>{a.fullName}</b><br />{a.line1}{a.line2 && <><br />{a.line2}</>}{a.landmark && <><br />Near {a.landmark}</>}<br />{a.city}, {a.state} – {a.pincode}<br /><span className="text-muted">{a.phone}</span>
            </address>
          </div>
        </motion.div>

        <div className="mt-10 flex flex-wrap justify-center gap-6 text-sm font-semibold">
          <Link href="/shop" className="link-underline">Continue shopping</Link>
          <Link href="/account/orders" className="link-underline">All my orders</Link>
        </div>
      </div>
    </div>
  );
}

function Info({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-3xl border border-ink/8 bg-paper p-5">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-clay-soft text-clay"><Icon className="h-5 w-5" /></span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{sub}</p>
    </div>
  );
}
