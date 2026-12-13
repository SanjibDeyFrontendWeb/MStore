"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Headphones, Mail, MapPin, Phone, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui";

const COLS = [
  { title: "Shop", links: [["Shop all", "/shop"], ["New arrivals", "/shop?sort=-createdAt"], ["Featured", "/shop?featured=true"], ["Sale", "/shop?onSale=true"], ["Categories", "/categories"]] },
  { title: "Company", links: [["About us", "/about"], ["Contact us", "/contact"], ["Request staff access", "/register"], ["Staff sign in", "/login"]] },
  { title: "Help", links: [["FAQ", "/faq"], ["Shipping policy", "/shipping-policy"], ["Returns & refunds", "/returns"], ["Track my orders", "/account/orders"]] },
  { title: "Legal", links: [["Privacy policy", "/privacy-policy"], ["Terms & conditions", "/terms"], ["Cookie notice", "/privacy-policy#cookies"]] },
];

const ADMIN_COL = { title: "Admin", links: [["Dashboard", "/admin"], ["Inventory", "/admin/inventory"], ["Orders", "/admin/orders"], ["Messages", "/admin/messages"]] };

const PROMISES = [
  [Truck, "Free delivery", "On orders over ₹2,999"],
  [RotateCcw, "7-day returns", "On unused items"],
  [ShieldCheck, "Secure orders", "Stock reserved instantly"],
  [Headphones, "Real support", "Mon–Sat, 10am–7pm"],
];

export default function Footer() {
  const { isAdmin } = useAuth();
  // role-aware: the admin column only renders for admins
  const cols = isAdmin ? [...COLS, ADMIN_COL] : COLS;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const subscribe = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api("/newsletter", { method: "POST", body: { email, source: "footer" } });
      toast.success(res.message);
      setEmail("");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="mt-28">
      {/* Service promises */}
      <div className="container-full">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[28px] border border-ink/8 bg-ink/8 lg:grid-cols-4">
          {PROMISES.map(([Icon, a, b]) => (
            <div key={a} className="group flex items-center gap-4 bg-paper p-5 transition-colors duration-500 hover:bg-white sm:p-7">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-clay-soft text-clay transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"><Icon className="h-5 w-5" /></span>
              <div><p className="font-display text-lg leading-tight">{a}</p><p className="text-xs text-muted">{b}</p></div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative mt-16 overflow-hidden bg-ink text-canvas grain">
        <div className="container-full relative pt-20 pb-10">
          {/* Newsletter */}
          <div className="grid gap-10 border-b border-canvas/10 pb-16 lg:grid-cols-2 lg:items-end">
            <div>
              <p className="eyebrow !text-canvas/50">The MStore letter</p>
              <h3 className="mt-4 max-w-xl font-display text-4xl leading-[1.05] sm:text-6xl">
                New arrivals, restocks & <span className="italic text-clay">quiet sales.</span>
              </h3>
            </div>
            <form onSubmit={subscribe} className="w-full">
              <div className="flex items-center gap-2 rounded-full border border-canvas/20 bg-white/5 p-1.5 pl-6 transition focus-within:border-clay">
                <Mail className="h-4 w-4 shrink-0 text-canvas/50" />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-canvas outline-none placeholder:text-canvas/40" aria-label="Email address" />
                <button disabled={busy} className="btn bg-clay !px-5 !py-3 text-white hover:bg-canvas hover:text-ink">{busy ? <Spinner /> : <>Subscribe <ArrowRight className="h-4 w-4" /></>}</button>
              </div>
              <p className="mt-3 pl-6 text-xs text-canvas/40">One email a fortnight. Unsubscribe any time. Read our <Link href="/privacy-policy" className="underline hover:text-canvas">privacy policy</Link>.</p>
            </form>
          </div>

          <div className="grid gap-12 pt-16 lg:grid-cols-[1.2fr_2.4fr]">
            <div>
              <Link href="/" className="font-display text-4xl font-semibold">MStore<span className="text-clay">.</span></Link>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-canvas/60">A small multi-product store with a careful eye — every shelf counted, every order accounted for.</p>
              <ul className="mt-6 space-y-2.5 text-sm text-canvas/70">
                <li className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-clay" /> 21 Linen Lane, Indiranagar, Bengaluru 560038</li>
                <li className="flex items-center gap-3"><Phone className="h-4 w-4 shrink-0 text-clay" /> +91 80 4000 2026</li>
                <li className="flex items-center gap-3"><Mail className="h-4 w-4 shrink-0 text-clay" /> hello@mstore.dev</li>
              </ul>
            </div>
            <div className={`grid grid-cols-2 gap-10 sm:grid-cols-3 ${isAdmin ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
              {cols.map((c) => (
                <div key={c.title}>
                  <p className="eyebrow !text-canvas/40">{c.title}</p>
                  <ul className="mt-5 space-y-3">
                    {c.links.map(([label, href]) => (
                      <li key={href}><Link href={href} className="link-underline text-sm text-canvas/75 transition hover:text-canvas">{label}</Link></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>


          <div className="mt-16 flex flex-col justify-between gap-4 border-t border-canvas/10 pt-6 text-xs text-canvas/50 sm:flex-row">
            <p>© {new Date().getFullYear()} MStore — Store Inventory & Orders. All rights reserved.</p>
            <div className="flex flex-wrap gap-5">
              <Link href="/privacy-policy" className="hover:text-canvas">Privacy</Link>
              <Link href="/terms" className="hover:text-canvas">Terms</Link>
              <Link href="/shipping-policy" className="hover:text-canvas">Shipping</Link>
              <Link href="/returns" className="hover:text-canvas">Returns</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
