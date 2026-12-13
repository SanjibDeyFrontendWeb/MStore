"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ChevronLeft, ChevronRight, Eye, EyeOff, Loader2, PackageOpen, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/format";

export function Spinner({ className }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin", className)} />;
}

export function Button({ variant = "primary", size, loading, children, className, ...props }) {
  return (
    <button
      className={cn(`btn-${variant}`, size === "sm" && "btn-sm", className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Field({ label, error, hint, children, className }) {
  return (
    <label className={cn("block", className)}>
      {label && <span className="field-label">{label}</span>}
      {children}
      {error ? (
        <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-1.5 block text-xs font-medium text-red-600">
          {error}
        </motion.span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function Input({ error, className, ...props }) {
  return <input className={cn("field", error && "field-error", className)} {...props} />;
}

/** Pull the 10-digit Indian number out of anything ("+91 98765 43210", "098765-43210", pasted text...). */
export function indianDigits(value) {
  // an explicit "+91" prefix (how values are stored) is never part of the 10 digits
  let d = String(value ?? "").replace(/^\s*\+\s*91/, "").replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
}

/**
 * Indian phone input: fixed "+91" prefix, digits only, max 10 digits.
 * `value` / `onChange` use the stored form "+91 9876543210" (or "" when empty).
 */
export function PhoneInput({ value, onChange, error, className, ...props }) {
  const digits = indianDigits(value);
  return (
    <div className={cn("field flex items-center gap-0 !p-0 focus-within:border-clay focus-within:bg-white focus-within:ring-4 focus-within:ring-clay/10", error && "field-error", className)}>
      <span className="flex select-none items-center gap-1.5 self-stretch border-r border-ink/10 pl-4 pr-3 text-sm font-semibold text-ink/70" aria-hidden>
        +91
      </span>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        pattern="[6-9][0-9]{9}"
        placeholder="9876543210"
        aria-label="Phone number, 10 digits after +91"
        className="min-w-0 flex-1 bg-transparent py-3 pl-3 pr-4 text-sm tracking-wide outline-none placeholder:text-muted/70"
        value={digits}
        onBeforeInput={(e) => {
          // Single digit with room left: let the browser insert it normally.
          // Anything else (letters, an 11th digit, autofill/IME text): insert only the digits that fit.
          const typed = e.data;
          if (!typed) return;
          const el = e.currentTarget;
          const start = el.selectionStart ?? el.value.length;
          const end = el.selectionEnd ?? start;
          if (/^\d$/.test(typed) && digits.length - (end - start) < 10) return;
          e.preventDefault();
          const next = indianDigits(el.value.slice(0, start) + typed + el.value.slice(end));
          if (next !== digits) onChange(next ? `+91 ${next}` : "");
        }}
        onChange={(e) => {
          const next = indianDigits(e.target.value);
          e.target.value = next; // keep the field itself in sync even if React skips a re-render
          onChange(next ? `+91 ${next}` : "");
        }}
        onPaste={(e) => {
          e.preventDefault();
          const next = indianDigits(e.clipboardData.getData("text"));
          onChange(next ? `+91 ${next}` : "");
        }}
        {...props}
      />
    </div>
  );
}

/** Password input with a show / hide toggle. */
export function PasswordInput({ error, className, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} className={cn("field pr-12", error && "field-error", className)} {...props} />
      <button
        type="button"
        onClick={(e) => { e.preventDefault(); setShow((s) => !s); }}
        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-ink/5 hover:text-ink"
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function Select({ error, className, children, ...props }) {
  return (
    <select className={cn("field", error && "field-error", className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ error, className, ...props }) {
  return <textarea className={cn("field min-h-[96px] resize-y", error && "field-error", className)} {...props} />;
}

const BADGE = {
  neutral: "bg-ink/6 text-ink/80",
  clay: "bg-clay-soft text-clay-dark",
  moss: "bg-moss-soft text-moss",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/15",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/15",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/15",
  dark: "bg-ink text-canvas",
};

export function Badge({ tone = "neutral", children, className, dot }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-transparent ring-inset", BADGE[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export const ORDER_TONE = { pending: "amber", processing: "blue", shipped: "violet", completed: "green", cancelled: "red" };
export const USER_TONE = { pending: "amber", approved: "green", blocked: "red" };
export const ROLE_TONE = { staff: "neutral", admin: "violet", superadmin: "dark" };

/** labels: optional { status: "Text" } — e.g. shoppers see "Delivered" for completed. */
export function StatusBadge({ status, map = ORDER_TONE, labels }) {
  return <Badge tone={map[status] || "neutral"} dot className="capitalize">{labels?.[status] ?? status}</Badge>;
}

export function Skeleton({ className }) {
  return <div className={cn("skeleton", className)} />;
}

export function EmptyState({ icon: Icon = PackageOpen, title, text, action, className }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={cn("flex flex-col items-center justify-center px-6 py-16 text-center", className)}>
      <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-sand text-ink/70">
        <Icon className="h-7 w-7" strokeWidth={1.5} />
      </div>
      <h3 className="font-display text-2xl">{title}</h3>
      {text && <p className="mt-2 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50/60 px-6 py-10 text-center">
      <AlertTriangle className="h-6 w-6 text-red-600" />
      <p className="text-sm font-medium text-red-800">{message || "Something went wrong"}</p>
      {onRetry && <button onClick={onRetry} className="btn-outline btn-sm">Try again</button>}
    </div>
  );
}

export function Pagination({ pagination, onChange, className }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const nums = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }

  return (
    <div className={cn("flex flex-col items-center justify-between gap-3 sm:flex-row", className)}>
      <p className="text-xs text-muted">Showing <b className="text-ink">{from}–{to}</b> of <b className="text-ink">{total}</b></p>
      <div className="flex items-center gap-1">
        <button aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 transition hover:border-ink disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" />
        </button>
        {nums.map((n, i) =>
          n === "…" ? <span key={`e${i}`} className="px-2 text-muted">…</span> : (
            <button key={n} onClick={() => onChange(n)} className={cn("h-9 min-w-9 rounded-full px-3 text-sm font-semibold transition", n === page ? "bg-ink text-canvas" : "hover:bg-ink/5")}>
              {n}
            </button>
          )
        )}
        <button aria-label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)} className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 transition hover:border-ink disabled:opacity-30">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = "md" }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const width = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={cn("relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl", width)}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-ink/8 px-6 py-5">
              <div>
                <h2 className="font-display text-2xl leading-tight">{title}</h2>
                {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
              </div>
              <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition hover:rotate-90 hover:bg-ink/5">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-ink/8 bg-paper px-6 py-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, text, confirmLabel = "Delete", loading, tone = "danger" }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant={tone} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="flex gap-4">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-sm leading-relaxed text-ink/75">{text}</p>
      </div>
    </Modal>
  );
}

export function StockPill({ stock, threshold }) {
  if (stock <= 0) return <Badge tone="red" dot>Out of stock</Badge>;
  if (stock <= threshold) return <Badge tone="amber" dot>Low · {stock} left</Badge>;
  return <Badge tone="green" dot>{stock} in stock</Badge>;
}
