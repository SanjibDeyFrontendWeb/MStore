"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, Banknote, CreditCard, Info, Lock, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { toast } from "sonner";
import RequireAuth from "@/components/RequireAuth";
import AddressFields, { EMPTY_ADDRESS, cleanAddress, validateAddress } from "@/components/store/AddressFields";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { api } from "@/lib/api";
import { FREE_SHIPPING_MIN, shippingFor } from "@/lib/india";
import { Button, EmptyState, Field, Input, PasswordInput, Textarea } from "@/components/ui";
import { FALLBACK_IMG, cn, money } from "@/lib/format";

export default function CheckoutPage() {
  return <RequireAuth audience="customer"><Checkout /></RequireAuth>;
}

// ---- demo card helpers ----
const digitsOnly = (v) => v.replace(/\D/g, "");
const formatCard = (v) => digitsOnly(v).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
const formatExpiry = (v) => {
  const d = digitsOnly(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
const luhn = (n) => {
  let sum = 0;
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i]);
    if (i % 2) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
};
const brandOf = (n) => (/^4/.test(n) ? "Visa" : /^(5[1-5]|2[2-7])/.test(n) ? "Mastercard" : /^3[47]/.test(n) ? "Amex" : /^(60|65|81|82|508)/.test(n) ? "RuPay" : null);

function validateCard(c) {
  const e = {};
  const n = digitsOnly(c.number);
  if (!/^\d{13,19}$/.test(n) || !luhn(n)) e.number = "Enter a valid card number";
  if (c.name.trim().length < 2) e.name = "Enter the name on the card";
  const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(c.expiry);
  if (!m) e.expiry = "Use MM/YY";
  else if (new Date(2000 + Number(m[2]), Number(m[1]), 1) <= new Date()) e.expiry = "This card has expired";
  if (!/^\d{3,4}$/.test(c.cvv)) e.cvv = "3 or 4 digits";
  return e;
}

/** Turn { "shippingAddress.pincode": msg } into { shipping: { pincode: msg } } etc. */
function splitErrors(fields) {
  const out = { shipping: {}, billing: {}, card: {}, other: {} };
  for (const [k, v] of Object.entries(fields || {})) {
    if (k.startsWith("shippingAddress.")) out.shipping[k.slice(16)] = v;
    else if (k.startsWith("billingAddress.")) out.billing[k.slice(15)] = v;
    else if (k.startsWith("payment.card.")) out.card[k.slice(13)] = v;
    else out.other[k] = v;
  }
  return out;
}

function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, count, clear, sync, loaded } = useCart();
  const router = useRouter();
  const [placed, setPlaced] = useState(false); // stops the empty-cart screen flashing after a successful order

  const [shipping, setShipping] = useState({ ...EMPTY_ADDRESS, fullName: user.name, phone: user.phone || "" });
  const [billingSame, setBillingSame] = useState(true);
  const [billing, setBilling] = useState({ ...EMPTY_ADDRESS });
  const [method, setMethod] = useState("cod");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({ shipping: {}, billing: {}, card: {}, other: {} });
  const [formError, setFormError] = useState(null);
  const [problems, setProblems] = useState([]);
  const [placing, setPlacing] = useState(false);

  // Clear a field's error as soon as that field changes (addresses + card)
  const prev = useRef({ shipping, billing, card });
  useEffect(() => {
    const changed = (a, b) => Object.keys(b).filter((k) => a[k] !== b[k]);
    const p = prev.current;
    const drop = { shipping: changed(p.shipping, shipping), billing: changed(p.billing, billing), card: changed(p.card, card) };
    prev.current = { shipping, billing, card };
    if (!drop.shipping.length && !drop.billing.length && !drop.card.length) return;
     
    setErrors((e) => {
      const next = { ...e };
      for (const group of ["shipping", "billing", "card"]) {
        if (!drop[group].some((k) => e[group][k])) continue;
        next[group] = { ...e[group] };
        drop[group].forEach((k) => delete next[group][k]);
      }
      return next;
    });
  }, [shipping, billing, card]);

  // Prefill from the last order's addresses
  useEffect(() => {
    api("/customer/summary").then(({ data }) => {
      if (data.lastAddress) setShipping((s) => (s.line1 ? s : { ...EMPTY_ADDRESS, ...data.lastAddress }));
      if (data.lastBilling && data.lastAddress && JSON.stringify(data.lastBilling) !== JSON.stringify(data.lastAddress)) {
        setBillingSame(false);
        setBilling({ ...EMPTY_ADDRESS, ...data.lastBilling });
      }
    }).catch(() => {});
  }, []);

  // Fresh prices / stock before paying
  useEffect(() => {
    if (!loaded || !items.length) return;
    Promise.all(items.map((i) => api(`/products/${i.slug || i._id}`).then((r) => r.data.product).catch(() => null)))
      .then((list) => sync(list.filter(Boolean)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const ship = shippingFor(subtotal);
  const total = subtotal + ship;
  const cardNumber = digitsOnly(card.number);
  const brand = brandOf(cardNumber);
  const outOfStock = items.some((i) => i.stock <= 0 || i.quantity > i.stock);
  const problemFor = useMemo(() => Object.fromEntries(problems.map((p) => [p.field, p.message])), [problems]);

  const scrollToFirstError = () => setTimeout(() => document.querySelector(".field-error, [data-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);

  const submit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setProblems([]);
    const local = {
      shipping: validateAddress(shipping),
      billing: billingSame ? {} : validateAddress(billing),
      card: method === "card" ? validateCard(card) : {},
      other: {},
    };
    if ([local.shipping, local.billing, local.card].some((x) => Object.keys(x).length)) {
      setErrors(local);
      setFormError("Please check the highlighted fields.");
      scrollToFirstError();
      return;
    }
    setErrors({ shipping: {}, billing: {}, card: {}, other: {} });
    setPlacing(true);
    try {
      const res = await api("/customer/orders", {
        method: "POST",
        body: {
          items: items.map((i) => ({ product: i._id, quantity: i.quantity })),
          shippingAddress: cleanAddress(shipping),
          billingSameAsShipping: billingSame,
          ...(!billingSame && { billingAddress: cleanAddress(billing) }),
          // the CVV stays in the browser — only number, name and expiry are checked by the server
          payment: method === "card" ? { method: "card", card: { number: cardNumber, name: card.name.trim(), expiry: card.expiry } } : { method: "cod" },
          ...(note.trim() && { note: note.trim() }),
        },
      });
      setPlaced(true);
      clear();
      router.replace(`/order-confirmed/${res.data.order._id}`);
    } catch (err) {
      const split = splitErrors(err.fields);
      setErrors(split);
      setFormError(err.message);
      if (Object.keys(split.other).length) {
        // stock problems come back keyed by product id
        setProblems(err.details.filter((d) => /^[a-f\d]{24}$/i.test(d.field)));
        const fresh = await Promise.all(items.map((i) => api(`/products/${i.slug || i._id}`).then((r) => r.data.product).catch(() => null)));
        sync(fresh.filter(Boolean));
      }
      toast.error(err.message);
      scrollToFirstError();
    } finally {
      setPlacing(false);
    }
  };

  if (placed) {
    return <div className="grid min-h-[70vh] place-items-center text-sm text-muted">Confirming your order…</div>;
  }

  if (loaded && !items.length) {
    return (
      <div className="container-x pt-44">
        <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Add a few things to your cart, then come back to check out." action={<Link href="/shop" className="btn-primary">Start shopping</Link>} />
      </div>
    );
  }

  return (
    <div className="container-x pb-10 pt-36 sm:pt-44">
      <Link href="/cart" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-ink"><ArrowLeft className="h-4 w-4" /> Back to cart</Link>
      <h1 className="mt-4 font-display text-6xl leading-none sm:text-7xl">Check<span className="italic text-clay">out</span></h1>
      <Steps />

      <form onSubmit={submit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1.55fr_1fr]">
        <div className="min-w-0 space-y-6">
          <AnimatePresence>
            {formError && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div role="alert" data-error className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}</div>
              </motion.div>
            )}
          </AnimatePresence>

          <Section n="1" title="Contact">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sand/60 px-4 py-3 text-sm">
              <div><p className="font-semibold">{user.name}</p><p className="text-muted">{user.email}</p></div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><ShieldCheck className="h-4 w-4" /> Signed in</span>
            </div>
          </Section>

          <Section n="2" title="Shipping address" subtitle="Where should we deliver?">
            <AddressFields value={shipping} onChange={setShipping} errors={errors.shipping} idPrefix="ship" />
          </Section>

          <Section n="3" title="Billing address" subtitle="As it should appear on your invoice.">
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-ink/10 bg-white px-4 py-3.5 text-sm font-medium">
              <input type="checkbox" checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} className="h-4 w-4 accent-[#b5532a]" />
              Same as shipping address
            </label>
            <AnimatePresence initial={false}>
              {!billingSame && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="pt-5"><AddressFields value={billing} onChange={setBilling} errors={errors.billing} idPrefix="bill" /></div>
                </motion.div>
              )}
            </AnimatePresence>
          </Section>

          <Section n="4" title="Payment">
            <div className="grid gap-3 sm:grid-cols-2">
              <PayOption active={method === "cod"} onClick={() => setMethod("cod")} icon={Banknote} title="Cash on Delivery" text="Pay in cash or UPI when the order arrives." />
              <PayOption active={method === "card"} onClick={() => setMethod("card")} icon={CreditCard} title="Credit / Debit card" text="Visa, Mastercard, RuPay, Amex." badge="Demo" />
            </div>
            <AnimatePresence initial={false}>
              {method === "card" && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="mt-5 space-y-5 rounded-2xl border border-ink/10 bg-white p-5">
                    <p className="flex gap-2 rounded-xl bg-sky-50 p-3 text-xs leading-relaxed text-sky-900">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      <span><b>Demo payment — no money is charged.</b> Use <button type="button" className="font-mono font-semibold underline" onClick={() => setCard((c) => ({ ...c, number: "4111 1111 1111 1111" }))}>4111 1111 1111 1111</button> with any future expiry and any CVV. <span className="font-mono">4000 0000 0000 0002</span> shows a declined card. Only the last 4 digits are saved.</span>
                    </p>
                    <Field label="Card number" error={errors.card.number}>
                      <div className="relative">
                        <Input value={card.number} onChange={(e) => setCard({ ...card, number: formatCard(e.target.value) })} inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456" error={errors.card.number} className="pr-24 font-mono tracking-wider" />
                        {brand && <span className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-canvas">{brand}</span>}
                      </div>
                    </Field>
                    <Field label="Name on card" error={errors.card.name}>
                      <Input value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} autoComplete="cc-name" placeholder="As printed on the card" maxLength={60} error={errors.card.name} />
                    </Field>
                    <div className="grid grid-cols-2 gap-5">
                      <Field label="Expiry" error={errors.card.expiry}>
                        <Input value={card.expiry} onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })} inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" error={errors.card.expiry} />
                      </Field>
                      <Field label="CVV" error={errors.card.cvv}>
                        <PasswordInput value={card.cvv} onChange={(e) => setCard({ ...card, cvv: digitsOnly(e.target.value).slice(0, 4) })} inputMode="numeric" autoComplete="cc-csc" placeholder="•••" error={errors.card.cvv} />
                      </Field>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Section>

          <Section n="5" title="Delivery note" subtitle="Optional — gate code, preferred time, etc.">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please call before delivery" maxLength={300} />
          </Section>
        </div>

        {/* summary */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="card p-6 sm:p-7">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-3xl">Your order</h2>
              <Link href="/cart" className="text-xs font-semibold link-underline">Edit cart</Link>
            </div>
            <ul className="mt-5 max-h-[320px] space-y-4 overflow-y-auto pr-1">
              {items.map((i) => {
                const issue = problemFor[i._id] || (i.stock <= 0 ? "Out of stock" : i.quantity > i.stock ? `Only ${i.stock} left` : null);
                return (
                  <li key={i._id} className="flex items-center gap-3">
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-sand">
                      <img src={i.image || FALLBACK_IMG} alt="" className="h-full w-full object-cover" />
                      <span className="absolute -right-0 -top-0 grid h-5 min-w-5 place-items-center rounded-bl-lg bg-ink px-1 text-[10px] font-bold text-canvas">{i.quantity}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{i.name}</p>
                      <p className="text-xs text-muted">{money(i.price)} × {i.quantity}</p>
                      {issue && <p className="text-xs font-semibold text-red-600">{issue}</p>}
                    </div>
                    <p className="text-sm font-bold">{money(i.price * i.quantity)}</p>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-6 space-y-3 border-t border-ink/10 pt-5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal ({count} item{count === 1 ? "" : "s"})</dt><dd className="font-semibold">{money(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd className={cn("font-semibold", !ship && "text-emerald-700")}>{ship ? money(ship) : "Free"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">GST</dt><dd className="font-semibold">Included</dd></div>
            </dl>
            {ship > 0 && <p className="mt-3 flex items-center gap-2 rounded-xl bg-moss-soft px-3 py-2 text-xs text-moss"><Truck className="h-3.5 w-3.5" /> Add {money(FREE_SHIPPING_MIN - subtotal)} more for free shipping</p>}
            <div className="mt-5 flex items-baseline justify-between border-t border-ink/10 pt-5"><span className="font-semibold">Total</span><span className="font-display text-4xl">{money(total)}</span></div>
            <Button variant="clay" className="mt-6 w-full !py-4" loading={placing} disabled={outOfStock || !items.length}>
              {method === "card" ? `Pay ${money(total)}` : `Place order · ${money(total)}`}
            </Button>
            {outOfStock && <p className="mt-2 text-center text-xs font-semibold text-red-600">Fix the items marked above in your cart first.</p>}
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted"><Lock className="h-3.5 w-3.5" /> Stock is reserved the moment you place the order.</p>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Steps() {
  const steps = ["Cart", "Details & payment", "Confirmation"];
  return (
    <ol className="mt-6 flex flex-wrap items-center gap-2 text-xs font-semibold">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className={cn("grid h-6 w-6 place-items-center rounded-full", i < 1 ? "bg-moss text-white" : i === 1 ? "bg-ink text-canvas" : "bg-ink/8 text-muted")}>{i + 1}</span>
          <span className={i === 1 ? "text-ink" : "text-muted"}>{s}</span>
          {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-ink/15" />}
        </li>
      ))}
    </ol>
  );
}

function Section({ n, title, subtitle, children }) {
  return (
    <section className="rounded-3xl border border-ink/8 bg-paper p-5 sm:p-7">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink font-display text-sm text-canvas">{n}</span>
        <div>
          <h2 className="font-display text-2xl leading-tight">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function PayOption({ active, onClick, icon: Icon, title, text, badge }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("relative flex items-start gap-3 rounded-2xl border-2 bg-white p-4 text-left transition", active ? "border-clay shadow-[0_10px_30px_-15px_rgba(181,83,42,0.6)]" : "border-ink/8 hover:border-ink/25")}>
      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl transition", active ? "bg-clay text-white" : "bg-sand text-ink")}><Icon className="h-5 w-5" /></span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-semibold">{title}{badge && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-700">{badge}</span>}</span>
        <span className="mt-0.5 block text-xs text-muted">{text}</span>
      </span>
      <span className={cn("absolute right-4 top-4 grid h-5 w-5 place-items-center rounded-full border-2 transition", active ? "border-clay" : "border-ink/20")}>
        {active && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
      </span>
    </button>
  );
}
