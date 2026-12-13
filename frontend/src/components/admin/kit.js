"use client";

import { motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { CountUp } from "@/components/motion";
import { cn } from "@/lib/format";

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="font-display text-4xl leading-none sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, format, icon: Icon, tone = "ink", hint, delay = 0, highlight }) {
  const tones = {
    ink: "bg-ink text-canvas",
    clay: "bg-clay-soft text-clay",
    moss: "bg-moss-soft text-moss",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
    sky: "bg-sky-50 text-sky-600",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={cn("admin-card group relative overflow-hidden p-5 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl", highlight && "ring-2 ring-amber-300")}
    >
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
        {Icon && <span className={cn("grid h-10 w-10 place-items-center rounded-xl transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110", tones[tone])}><Icon className="h-[18px] w-[18px]" /></span>}
      </div>
      <p className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
        {typeof value === "number" ? <CountUp value={value} format={format} /> : value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </motion.div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…", className }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="field !rounded-xl !bg-white !py-2.5 pl-10 pr-9" />
      {value && <button onClick={() => onChange("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label="Clear"><X className="h-4 w-4" /></button>}
    </div>
  );
}

export function Segmented({ options, value, onChange, counts }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-white p-1 shadow-sm">
      {options.map((o) => {
        const [val, label] = Array.isArray(o) ? o : [o, o];
        return (
          <button key={val} onClick={() => onChange(val)} className={cn("relative rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors", value === val ? "text-canvas" : "text-muted hover:text-ink")}>
            {value === val && <motion.span layoutId={`seg-${options.join("")}`} className="absolute inset-0 rounded-lg bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">{label}{counts?.[val] !== undefined && <span className="ml-1.5 opacity-60">{counts[val]}</span>}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TableShell({ children, footer }) {
  return (
    <div className="admin-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px]">{children}</table>
      </div>
      {footer && <div className="border-t border-ink/6 px-4 py-4">{footer}</div>}
    </div>
  );
}

export function RowSkeleton({ cols = 6, rows = 6 }) {
  return Array.from({ length: rows }).map((_, r) => (
    <tr key={r} className="border-t border-ink/5">
      {Array.from({ length: cols }).map((__, c) => (
        <td key={c} className="table-cell"><div className="skeleton h-4" style={{ width: `${50 + ((r + c) % 4) * 12}%` }} /></td>
      ))}
    </tr>
  ));
}

export function IconButton({ icon: Icon, label, onClick, tone = "default", disabled }) {
  const tones = {
    default: "hover:bg-ink hover:text-canvas",
    danger: "hover:bg-red-600 hover:text-white",
    success: "hover:bg-emerald-600 hover:text-white",
    clay: "hover:bg-clay hover:text-white",
  };
  return (
    <button onClick={onClick} disabled={disabled} title={label} aria-label={label} className={cn("grid h-8 w-8 place-items-center rounded-lg text-ink/60 transition-all duration-200 hover:scale-105 disabled:pointer-events-none disabled:opacity-30", tones[tone])}>
      <Icon className="h-4 w-4" />
    </button>
  );
}
