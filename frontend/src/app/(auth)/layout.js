"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

export default function AuthLayout({ children }) {
  const shopper = ["/signin", "/signup"].includes(usePathname());
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <motion.img
          initial={{ scale: 1.15 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
          src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80"
          onError={(e) => { e.currentTarget.src = "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1600&q=80"; }}
          alt="Boutique store interior"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/10" />
        <div className="relative flex h-full flex-col justify-between p-12 text-canvas">
          <Link href="/" className="flex items-baseline gap-0.5 font-display text-3xl font-semibold">MStore<span className="h-2 w-2 rounded-full bg-clay" /></Link>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 1 }}>
            <p className="font-display text-5xl leading-[1.05] xl:text-6xl">
              {shopper
                ? <>“Fewer, better things, <span className="italic text-clay">delivered</span> to your door.”</>
                : <>“Know what’s on the shelf, <span className="italic text-clay">before</span> you promise it.”</>}
            </p>
            <p className="mt-6 text-sm text-canvas/60">{shopper ? "Free delivery over ₹2,999 · Cash on Delivery across India." : "Store Inventory & Orders — for teams who care about every unit."}</p>
          </motion.div>
        </div>
      </div>
      <div className="flex flex-col bg-canvas">
        <div className="flex items-center justify-between p-6 lg:hidden">
          <Link href="/" className="font-display text-2xl font-semibold">MStore<span className="text-clay">.</span></Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12">{children}</div>
      </div>
    </div>
  );
}
