"use client";

import Link from "next/link";
import { ArrowRight, Boxes, ChevronRight, HeartHandshake, Leaf, ShieldCheck } from "lucide-react";
import { useFetch } from "@/lib/useFetch";
import { CountUp, Parallax, Reveal, SplitWords, Stagger, StaggerItem } from "@/components/motion";

const U = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const VALUES = [
  [Boxes, "Honest stock", "What the shelf says is what we have. Every unit is counted and every movement is logged."],
  [Leaf, "Fewer, better things", "We choose small brands and durable materials over endless choice."],
  [HeartHandshake, "People first", "Store teams, customers and makers are treated as partners, not numbers."],
  [ShieldCheck, "Safe by design", "Role-based access, hashed passwords and server-checked orders protect everyone."],
];

const TIMELINE = [
  ["2021", "A single shelf", "MStore begins as a small corner of a Bengaluru studio selling coffee, books and mugs."],
  ["2023", "Eight departments", "Fashion, footwear, home and electronics join the shelves as the team grows."],
  ["2025", "Inventory, rebuilt", "A real-time stock system replaces spreadsheets: no more overselling the last unit."],
  ["2026", "Store teams online", "Staff across cities order for their stores with approvals, history and live stock."],
];

export default function AboutPage() {
  const products = useFetch("/products", { query: { limit: 1 } });
  const cats = useFetch("/categories");

  return (
    <div className="pt-36 sm:pt-44">
      <div className="container-x">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted">
          <Link href="/" className="hover:text-ink">Home</Link><ChevronRight className="h-3 w-3" /><span className="text-ink">About</span>
        </nav>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <h1 className="font-display text-[clamp(3rem,7vw,7rem)] leading-[0.94] tracking-[-0.03em]">
            <SplitWords text="A small store with a long memory." italicWords={[4, 5]} />
          </h1>
          <Reveal delay={0.3}>
            <p className="text-lg leading-relaxed text-muted">We believe a good shop is built on trust: knowing exactly what is on the shelf, keeping every promise, and treating the people who run it well.</p>
          </Reveal>
        </div>
      </div>

      <Reveal className="container-x mt-14">
        <Parallax className="h-[55vh] min-h-[380px] rounded-[36px]" offset={80}>
          <img src={U("1441984904996-e0b6ba687e04")} alt="Inside the MStore studio" className="h-full w-full object-cover" />
        </Parallax>
      </Reveal>

      <section className="container-x mt-24 grid gap-12 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow">Our story</p>
          <h2 className="mt-3 font-display text-4xl leading-[1.05] sm:text-5xl">Classic retail values, <span className="italic text-clay">modern tools.</span></h2>
        </Reveal>
        <Reveal delay={0.1} className="space-y-5 text-lg leading-relaxed text-ink/75">
          <p>MStore started as one shelf in a Bengaluru studio. As it grew, so did the problem every shop knows: two people selling the same last item, stock counts that drifted, and orders nobody could find.</p>
          <p>So we rebuilt the store around its inventory. Every order now reserves stock the moment it is placed, every change is recorded, and every team member sees the same live numbers — whether they are browsing the shop or running the dashboard.</p>
        </Reveal>
      </section>

      <section className="container-x mt-24">
        <Stagger className="grid grid-cols-2 gap-px overflow-hidden rounded-[32px] border border-ink/8 bg-ink/8 lg:grid-cols-4">
          {[[products.data?.pagination?.total ?? 0, "Products"], [cats.data?.items?.length ?? 0, "Departments"], [24, "Hour dispatch"], [7, "Day returns"]].map(([v, l]) => (
            <StaggerItem key={l} className="bg-canvas p-8 sm:p-10">
              <p className="font-display text-6xl"><CountUp value={v} /></p>
              <p className="mt-2 text-sm text-muted">{l}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="container-x mt-28">
        <Reveal><p className="eyebrow">What we stand for</p><h2 className="mt-3 font-display text-4xl sm:text-6xl">Our <span className="italic text-clay">values.</span></h2></Reveal>
        <Stagger className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(([Icon, t, d]) => (
            <StaggerItem key={t}>
              <div className="group h-full rounded-[28px] border border-ink/8 bg-paper p-7 transition-all duration-500 hover:-translate-y-2 hover:bg-ink hover:text-canvas">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-clay-soft text-clay transition group-hover:bg-clay group-hover:text-white"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-6 font-display text-2xl">{t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted transition group-hover:text-canvas/70">{d}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="container-x mt-28">
        <Reveal><p className="eyebrow">Milestones</p><h2 className="mt-3 font-display text-4xl sm:text-6xl">How we <span className="italic text-clay">got here.</span></h2></Reveal>
        <div className="relative mt-14">
          <div className="absolute left-[7px] top-2 h-full w-px bg-ink/10 lg:left-0 lg:top-[7px] lg:h-px lg:w-full" />
          <div className="grid gap-10 lg:grid-cols-4">
            {TIMELINE.map(([y, t, d], i) => (
              <Reveal key={y} delay={i * 0.1} className="relative pl-10 lg:pl-0 lg:pt-12">
                <span className="absolute left-0 top-1 h-[15px] w-[15px] rounded-full border-4 border-canvas bg-clay ring-1 ring-clay lg:top-0" />
                <p className="font-display text-5xl text-clay">{y}</p>
                <h3 className="mt-3 text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x mt-28">
        <Reveal>
          <div className="grid overflow-hidden rounded-[36px] bg-ink text-canvas lg:grid-cols-2">
            <img src={U("1556740758-90de374c12ad", 1200)} alt="" className="h-72 w-full object-cover lg:h-full" />
            <div className="p-10 sm:p-14">
              <h2 className="font-display text-4xl leading-tight sm:text-5xl">Come and see the <span className="italic text-[#e8a27f]">shelves.</span></h2>
              <p className="mt-4 text-canvas/65">Browse the full catalogue online, or request a staff account to start ordering for your store.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/shop" className="btn bg-canvas text-ink hover:bg-clay hover:text-white">Shop now <ArrowRight className="h-4 w-4" /></Link>
                <Link href="/contact" className="btn border border-canvas/25 text-canvas hover:bg-canvas/10">Contact us</Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
