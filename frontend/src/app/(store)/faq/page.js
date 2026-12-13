"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Minus, Plus, Search } from "lucide-react";
import { EASE, Reveal } from "@/components/motion";
import { cn } from "@/lib/format";

const FAQS = [
  ["Accounts", "How do I get an account?", "Choose “Request staff access”, fill in your name, work email and a password. Your account is created as pending — an administrator approves it, and then you can sign in and order."],
  ["Accounts", "Why can’t I sign in yet?", "New accounts need admin approval first. If your account was approved and you still can’t sign in, it may have been blocked — contact an administrator or use the contact form."],
  ["Accounts", "How do I change my password?", "Go to Profile → Security. Changing your password signs you out on every other device."],
  ["Orders", "How do I place an order?", "Add products to your cart from the shop, open the cart and press “Place order”. You can order several products in one go."],
  ["Orders", "What happens if something goes out of stock while I’m ordering?", "Stock is checked again on the server the moment you place the order. If any item is short, the whole order is declined and you’ll see exactly which items and how many are available — nothing is half-reserved."],
  ["Orders", "Can I cancel an order?", "Yes, while it is still pending. Open the order and choose “Cancel order” — the stock goes straight back on the shelf. Processing orders can be cancelled by an admin."],
  ["Orders", "Where can I see my past orders?", "Under My orders. Each order shows its items, totals and a full status timeline."],
  ["Shipping", "How long does delivery take?", "Orders are dispatched within 24 hours of processing. Delivery takes 1–7 business days depending on location — see the shipping policy for details."],
  ["Shipping", "Is delivery free?", "Delivery is free on orders of ₹2,999 or more, and ₹99 otherwise."],
  ["Returns", "Can I return an item?", "Most unused items can be returned within 7 days of delivery. Opened beauty and food products are excluded."],
  ["Returns", "When will I get my refund?", "Within 5–7 business days of us receiving and checking the return."],
  ["Admin", "What can an admin do?", "Admins manage products, categories and stock, approve or block staff accounts, update order status and see the dashboard and revenue reports."],
  ["Admin", "What is the difference between admin and super admin?", "A super admin can do everything an admin can, plus create other admins and change roles. Admins can only manage staff accounts."],
];

const TOPICS = ["All", ...Array.from(new Set(FAQS.map((f) => f[0])))];

export default function FaqPage() {
  const [topic, setTopic] = useState("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(0);

  const list = useMemo(() => FAQS.filter(([t, question, a]) =>
    (topic === "All" || t === topic) && (!q || (question + a).toLowerCase().includes(q.toLowerCase()))), [topic, q]);

  return (
    <div className="pt-36 sm:pt-44">
      <div className="container-x">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted">
          <Link href="/" className="hover:text-ink">Home</Link><ChevronRight className="h-3 w-3" /><span>Help</span><ChevronRight className="h-3 w-3" /><span className="text-ink">FAQ</span>
        </nav>
        <Reveal className="mx-auto mt-10 max-w-3xl text-center">
          <p className="eyebrow">Help centre</p>
          <h1 className="mt-4 font-display text-5xl leading-[0.98] tracking-tight sm:text-7xl">Questions, <span className="italic text-clay">answered.</span></h1>
          <p className="mt-6 text-lg text-muted">Everything about accounts, orders, delivery and returns.</p>
          <div className="mx-auto mt-10 flex max-w-xl items-center gap-3 rounded-full border border-ink/10 bg-white px-5 py-3.5 shadow-sm transition focus-within:border-ink">
            <Search className="h-5 w-5 text-muted" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(0); }} placeholder="Search the FAQ…" className="flex-1 bg-transparent outline-none" aria-label="Search the FAQ" />
          </div>
        </Reveal>

        <div className="mx-auto mt-12 max-w-3xl">
          <div className="scrollbar-none flex justify-center gap-2 overflow-x-auto">
            {TOPICS.map((t) => (
              <button key={t} onClick={() => { setTopic(t); setOpen(0); }} className={cn("relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors", topic === t ? "text-canvas" : "text-ink/60 hover:text-ink")}>
                {topic === t && <motion.span layoutId="faq-pill" className="absolute inset-0 rounded-full bg-ink" />}
                <span className="relative">{t}</span>
              </button>
            ))}
          </div>

          <div className="mt-10 divide-y divide-ink/8 border-y border-ink/8">
            {list.length === 0 && <p className="py-12 text-center text-muted">No questions match “{q}”.</p>}
            {list.map(([t, question, answer], i) => (
              <div key={question}>
                <button onClick={() => setOpen(open === i ? -1 : i)} className="group flex w-full items-center gap-5 py-6 text-left" aria-expanded={open === i}>
                  <span className="hidden w-20 shrink-0 text-[10px] font-bold uppercase tracking-widest text-clay sm:block">{t}</span>
                  <span className="flex-1 font-display text-xl transition-colors group-hover:text-clay sm:text-2xl">{question}</span>
                  <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-all duration-300", open === i ? "border-ink bg-ink text-canvas" : "border-ink/15")}>
                    {open === i ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {open === i && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }} className="overflow-hidden">
                      <p className="pb-7 leading-relaxed text-ink/70 sm:pl-[100px] sm:pr-14">{answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>

          <Reveal>
            <div className="mt-14 grid gap-4 sm:grid-cols-3">
              {[["/shipping-policy", "Shipping policy", "Delivery times & charges"], ["/returns", "Returns & refunds", "7-day returns"], ["/contact", "Contact us", "We reply within a day"]].map(([href, a, b]) => (
                <Link key={href} href={href} className="group rounded-3xl border border-ink/8 bg-paper p-6 transition hover:-translate-y-1 hover:border-ink hover:shadow-lg">
                  <p className="font-display text-xl">{a}</p>
                  <p className="mt-1 text-sm text-muted">{b}</p>
                  <ChevronRight className="mt-6 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
