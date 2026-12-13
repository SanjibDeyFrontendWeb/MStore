"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useFetch } from "@/lib/useFetch";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { ErrorState } from "@/components/ui";
import { FALLBACK_IMG } from "@/lib/format";

export default function CategoriesPage() {
  const { data, loading, error, reload } = useFetch("/categories");

  return (
    <div className="container-full pt-36 sm:pt-44">
      <Reveal>
        <p className="eyebrow">Departments</p>
        <h1 className="mt-3 max-w-3xl font-display text-6xl leading-[0.95] sm:text-8xl">
          Everything, <span className="italic text-clay">in its place.</span>
        </h1>
      </Reveal>

      {error && <div className="mt-12"><ErrorState message={error.message} onRetry={reload} /></div>}

      <Stagger className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {(loading ? Array.from({ length: 6 }) : data?.items ?? []).map((c, i) => (
          <StaggerItem key={c?._id ?? i}>
            {c ? (
              <Link href={`/shop?category=${c.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[26px] bg-sand">
                  <img src={c.image || FALLBACK_IMG} alt={c.name} className="h-full w-full object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-110" />
                  <div className="absolute inset-0 bg-ink/0 transition-colors duration-500 group-hover:bg-ink/20" />
                  <span className="absolute right-4 top-4 grid h-12 w-12 place-items-center rounded-full bg-canvas opacity-0 transition-all duration-500 group-hover:rotate-45 group-hover:opacity-100">
                    <ArrowUpRight className="h-5 w-5" />
                  </span>
                </div>
                <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-ink/10 pb-5">
                  <div>
                    <h2 className="font-display text-3xl transition-colors group-hover:text-clay">{c.name}</h2>
                    <p className="mt-1 text-sm text-muted">{c.description}</p>
                  </div>
                  <span className="font-display text-xl text-muted">{String(c.productCount ?? 0).padStart(2, "0")}</span>
                </div>
              </Link>
            ) : (
              <div><div className="skeleton aspect-[4/3] !rounded-[26px]" /><div className="skeleton mt-5 h-8 w-1/2" /></div>
            )}
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  );
}
