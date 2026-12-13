"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { FALLBACK_IMG, money } from "@/lib/format";

export default function CartDrawer() {
  const { items, open, setOpen, update, remove, subtotal, count } = useCart();
  const { isCustomer } = useAuth();

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[75]">
          <motion.div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-canvas shadow-2xl"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 300 }}
          >
            <div className="flex items-center justify-between border-b border-ink/8 px-6 py-5">
              <div>
                <h2 className="font-display text-2xl">Your cart</h2>
                <p className="text-xs text-muted">{count} item{count === 1 ? "" : "s"}</p>
              </div>
              <button onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full transition hover:rotate-90 hover:bg-ink/6" aria-label="Close cart"><X className="h-5 w-5" /></button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <div className="mb-5 grid h-20 w-20 place-items-center rounded-full bg-sand"><ShoppingBag className="h-8 w-8 text-ink/60" strokeWidth={1.4} /></div>
                <p className="font-display text-2xl">Nothing here yet</p>
                <p className="mt-2 text-sm text-muted">Add products from the catalogue to build an order.</p>
                <Link href="/shop" onClick={() => setOpen(false)} className="btn-primary mt-6">Browse products</Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
                  <AnimatePresence initial={false}>
                    {items.map((i) => (
                      <motion.li key={i._id} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30, height: 0 }} className="flex gap-4">
                        <Link href={`/products/${i.slug}`} onClick={() => setOpen(false)} className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-sand">
                          <img src={i.image || FALLBACK_IMG} alt={i.name} className="h-full w-full object-cover" />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">{i.brand}</p>
                              <p className="truncate text-sm font-semibold">{i.name}</p>
                            </div>
                            <button onClick={() => remove(i._id)} className="text-ink/40 transition hover:text-red-600" aria-label={`Remove ${i.name}`}><Trash2 className="h-4 w-4" /></button>
                          </div>
                          <div className="mt-auto flex items-center justify-between">
                            <Qty value={i.quantity} max={i.stock} onChange={(q) => update(i._id, q)} />
                            <p className="text-sm font-bold">{money(i.price * i.quantity)}</p>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="border-t border-ink/8 bg-paper px-6 py-5">
                  <div className="flex items-center justify-between text-sm"><span className="text-muted">Subtotal</span><span className="font-display text-2xl">{money(subtotal)}</span></div>
                  <p className="mt-1 text-xs text-muted">Stock is re-checked by the server when you place the order.</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link href="/cart" onClick={() => setOpen(false)} className="btn-outline">View cart</Link>
                    <Link href={isCustomer ? "/checkout" : "/cart?checkout=1"} onClick={() => setOpen(false)} className="btn-clay">Checkout</Link>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Qty({ value, max, onChange, size = "sm" }) {
  const lg = size === "lg";
  const btn = `grid place-items-center rounded-full transition hover:bg-ink/6 disabled:opacity-30 disabled:hover:bg-transparent ${lg ? "h-10 w-10" : "h-7 w-7"}`;
  return (
    <div className={`grid shrink-0 grid-cols-[auto_1fr_auto] items-center justify-self-start rounded-full border border-ink/12 bg-white ${lg ? "h-12 w-[132px] px-1" : "h-9 w-[112px] px-1"}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} className={btn} aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></button>
      <span className="text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} className={btn} aria-label="Increase"><Plus className="h-3.5 w-3.5" /></button>
    </div>
  );
}
