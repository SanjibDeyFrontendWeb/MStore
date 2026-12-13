"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowRight, Lock, ShoppingBag, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Qty } from "@/components/store/CartDrawer";
import { Button, EmptyState, Field, Input, Textarea } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { FALLBACK_IMG, cn, money } from "@/lib/format";
import { FREE_SHIPPING_MIN, shippingFor } from "@/lib/india";

export default function CartPage() {
  return <Suspense fallback={<div className="min-h-screen" />}><Cart /></Suspense>;
}

function Cart() {
  const { items, update, remove, subtotal, count, clear, sync, loaded } = useCart();
  const { user, isTeam } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [customerName, setCustomerName] = useState("");
  const [note, setNote] = useState("");
  const [placing, setPlacing] = useState(false);
  const [problems, setProblems] = useState([]);

  // Refresh cached prices / stock from the API once the saved cart has loaded
  useEffect(() => {
    if (!loaded || !items.length) return;
    Promise.all(items.map((i) => api(`/products/${i.slug || i._id}`).then((r) => r.data.product).catch(() => null)))
      .then((list) => sync(list.filter(Boolean)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  useEffect(() => {
    if (params.get("checkout")) document.getElementById("checkout")?.scrollIntoView({ behavior: "smooth" });
  }, [params]);

  // Shoppers (and guests) go through the full checkout; team accounts place internal orders right here.
  const shopper = !isTeam;
  const ship = shopper ? shippingFor(subtotal) : 0;

  const placeOrder = async () => {
    if (shopper) {
      router.push(user ? "/checkout" : "/signin?next=/checkout");
      return;
    }
    setPlacing(true);
    setProblems([]);
    try {
      const res = await api("/orders", {
        method: "POST",
        body: {
          items: items.map((i) => ({ product: i._id, quantity: i.quantity })),
          ...(customerName.trim() && { customerName: customerName.trim() }),
          ...(note.trim() && { note: note.trim() }),
        },
      });
      clear();
      toast.success(res.message);
      router.push(`/orders/${res.data.order._id}?placed=1`);
    } catch (err) {
      toast.error(err.message);
      setProblems(err.details?.length ? err.details : []);
      // pull fresh stock so the user can fix quantities
      const fresh = await Promise.all(items.map((i) => api(`/products/${i.slug || i._id}`).then((r) => r.data.product).catch(() => null)));
      sync(fresh.filter(Boolean));
    } finally {
      setPlacing(false);
    }
  };

  if (!items.length) {
    return (
      <div className="container-x pt-44">
        <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Browse the catalogue and add products to start an order." action={<Link href="/shop" className="btn-primary">Start shopping</Link>} />
      </div>
    );
  }

  const problemFor = (id) => problems.find((p) => p.field === id)?.message;

  return (
    <div className="container-x pt-36 sm:pt-44">
      <Reveal>
        <p className="eyebrow">{shopper ? "Step 1 of 3 · Review your cart" : "Step 1 of 2 · Review"}</p>
        <h1 className="mt-3 font-display text-6xl leading-none sm:text-7xl">Your <span className="italic text-clay">cart</span></h1>
      </Reveal>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="hidden grid-cols-[1fr_140px_120px_40px] gap-4 border-b border-ink/10 pb-3 text-[11px] font-semibold uppercase tracking-wider text-muted sm:grid">
            <span>Product</span><span>Quantity</span><span className="text-right">Total</span><span />
          </div>
          <ul>
            <AnimatePresence initial={false}>
              {items.map((i) => {
                const issue = problemFor(i._id) || (i.stock <= 0 ? "Now out of stock — remove this item" : i.quantity > i.stock ? `Only ${i.stock} left` : null);
                return (
                  <motion.li key={i._id} layout exit={{ opacity: 0, height: 0 }} className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-ink/8 py-6 sm:grid-cols-[1fr_140px_120px_40px]">
                    <div className="flex items-center gap-4">
                      <Link href={`/products/${i.slug}`} className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-sand">
                        <img src={i.image || FALLBACK_IMG} alt={i.name} className="h-full w-full object-cover transition-transform duration-500 hover:scale-110" />
                      </Link>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">{i.brand}</p>
                        <Link href={`/products/${i.slug}`} className="font-semibold hover:text-clay">{i.name}</Link>
                        <p className="text-sm text-muted">{money(i.price)} each</p>
                        {issue && <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-600"><AlertTriangle className="h-3.5 w-3.5" /> {issue}</p>}
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center justify-between sm:contents">
                      <Qty value={i.quantity} max={Math.max(i.stock, 1)} onChange={(q) => update(i._id, q)} />
                      <p className="text-right font-bold">{money(i.price * i.quantity)}</p>
                      <button onClick={() => remove(i._id)} className="grid h-9 w-9 place-items-center rounded-full text-ink/40 transition hover:bg-red-50 hover:text-red-600" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          <Link href="/shop" className="mt-6 inline-flex text-sm font-semibold link-underline">← Continue shopping</Link>
        </div>

        <aside id="checkout" className="lg:sticky lg:top-28 lg:self-start">
          <div className="card p-7">
            <p className="eyebrow">{shopper ? "Summary" : "Step 2 of 2 · Place order"}</p>
            <h2 className="mt-2 font-display text-3xl">Order summary</h2>
            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Items</dt><dd className="font-semibold">{count}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-semibold">{money(subtotal)}</dd></div>
              {shopper && <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd className={cn("font-semibold", !ship && "text-emerald-700")}>{ship ? money(ship) : "Free"}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Tax</dt><dd className="font-semibold">Included</dd></div>
            </dl>
            {shopper && ship > 0 && <p className="mt-4 flex items-center gap-2 rounded-xl bg-moss-soft px-3 py-2 text-xs text-moss"><Truck className="h-3.5 w-3.5" /> Add {money(FREE_SHIPPING_MIN - subtotal)} more for free shipping</p>}
            <div className="my-6 h-px bg-ink/10" />
            <div className="flex items-baseline justify-between"><span className="font-semibold">Total</span><span className="font-display text-4xl">{money(subtotal + ship)}</span></div>

            {shopper ? (
              <p className="mt-7 flex items-start gap-2 rounded-2xl bg-sand p-4 text-sm"><Lock className="mt-0.5 h-4 w-4 shrink-0" /> {user ? "Next: delivery address and payment — Cash on Delivery or card." : "Sign in or create an account to check out. Your cart is saved."}</p>
            ) : user ? (
              <div className="mt-7 space-y-4">
                <Field label="Customer name (optional)"><Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="e.g. Walk-in customer" maxLength={80} /></Field>
                <Field label="Order note (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Packing instructions, reference…" maxLength={500} /></Field>
              </div>
            ) : null}

            <Button variant="clay" className="mt-6 w-full !py-4" loading={placing} onClick={placeOrder} disabled={items.some((i) => i.stock <= 0)}>
              {shopper ? (user ? "Proceed to checkout" : "Sign in to check out") : "Place order"} <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="mt-3 text-center text-xs text-muted">{shopper ? "Free delivery over ₹2,999 · Cash on Delivery available" : "Stock is verified and reserved by the server in one atomic step."}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
