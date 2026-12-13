"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronRight, Mail, Printer } from "lucide-react";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/format";

const POLICIES = [
  ["/privacy-policy", "Privacy Policy"],
  ["/terms", "Terms & Conditions"],
  ["/shipping-policy", "Shipping Policy"],
  ["/returns", "Returns & Refunds"],
  ["/faq", "FAQ"],
];

/**
 * Shared layout for long-form legal / policy pages: hero, sticky table of contents
 * with scroll-spy, numbered sections and a contact card.
 * sections: [{ id, title, body: ReactNode }]
 */
export default function PolicyPage({ eyebrow = "Legal", title, italic, intro, updated, sections, current }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-30% 0px -60% 0px" }
    );
    sections.forEach((s) => { const el = document.getElementById(s.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [sections]);

  return (
    <div className="pt-36 sm:pt-44">
      <div className="container-x">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted">
          <Link href="/" className="hover:text-ink">Home</Link><ChevronRight className="h-3 w-3" />
          <span>{eyebrow}</span><ChevronRight className="h-3 w-3" />
          <span className="text-ink">{title} {italic}</span>
        </nav>
        <Reveal className="mt-8 grid gap-8 border-b border-ink/10 pb-14 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-4 font-display text-5xl leading-[0.98] tracking-tight sm:text-7xl">
              {title} {italic && <span className="italic text-clay">{italic}</span>}
            </h1>
            {intro && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{intro}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            {updated && <span className="rounded-full bg-paper px-4 py-2 text-xs font-semibold text-muted">Last updated · {updated}</span>}
            <button onClick={() => window.print()} className="flex items-center gap-2 rounded-full border border-ink/10 px-4 py-2 text-xs font-semibold transition hover:border-ink"><Printer className="h-3.5 w-3.5" /> Print</button>
          </div>
        </Reveal>
      </div>

      <div className="container-x mt-14 grid gap-14 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow">On this page</p>
          <ol className="mt-4 space-y-1 border-l border-ink/10">
            {sections.map((s, i) => (
              <li key={s.id} className="relative">
                {active === s.id && <motion.span layoutId="toc-bar" className="absolute -left-px top-0 h-full w-0.5 bg-clay" />}
                <a href={`#${s.id}`} className={cn("block py-1.5 pl-4 text-sm transition-colors", active === s.id ? "font-semibold text-ink" : "text-muted hover:text-ink")}>
                  <span className="mr-2 text-xs tabular-nums text-ink/30">{String(i + 1).padStart(2, "0")}</span>{s.title}
                </a>
              </li>
            ))}
          </ol>
          <div className="mt-10 hidden lg:block">
            <p className="eyebrow">Related</p>
            <ul className="mt-4 space-y-2 text-sm">
              {POLICIES.filter(([h]) => h !== current).map(([h, l]) => (
                <li key={h}><Link href={h} className="group flex items-center gap-2 text-muted hover:text-ink">{l} <ArrowRight className="h-3 w-3 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" /></Link></li>
              ))}
            </ul>
          </div>
        </aside>

        <article className="min-w-0 max-w-3xl">
          {sections.map((s, i) => (
            <Reveal key={s.id} amount={0.05}>
              <section id={s.id} className="scroll-mt-32 border-b border-ink/8 py-10 first:pt-0">
                <h2 className="flex items-baseline gap-4 font-display text-3xl tracking-tight sm:text-[2.1rem]">
                  <span className="text-base text-clay tabular-nums">{String(i + 1).padStart(2, "0")}</span>{s.title}
                </h2>
                <div className="prose-policy mt-5">{s.body}</div>
              </section>
            </Reveal>
          ))}

          <Reveal>
            <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-[28px] bg-ink p-8 text-canvas sm:flex-row sm:items-center sm:p-10">
              <div>
                <p className="font-display text-2xl sm:text-3xl">Still have a question?</p>
                <p className="mt-2 text-sm text-canvas/60">Our team replies within one business day, Monday to Saturday.</p>
              </div>
              <Link href="/contact" className="btn bg-canvas text-ink hover:bg-clay hover:text-white"><Mail className="h-4 w-4" /> Contact us</Link>
            </div>
          </Reveal>
        </article>
      </div>
    </div>
  );
}
