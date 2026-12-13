"use client";

import { motion } from "framer-motion";
import { Check, ClipboardList, Home, Package, Truck, XCircle } from "lucide-react";
import { CUSTOMER_STATUS, TRACK_STEPS } from "@/lib/india";
import { cn, dateTime } from "@/lib/format";

const ICONS = { pending: ClipboardList, processing: Package, shipped: Truck, completed: Home };

/**
 * Placed → Packed → Shipped → Delivered progress bar, with the time each step happened
 * (taken from the order's status history). A cancelled order shows a single red state.
 */
export default function OrderTracker({ order, compact = false }) {
  const when = Object.fromEntries((order.statusHistory || []).map((h) => [h.status, h.at]));

  if (order.status === "cancelled") {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800">
        <XCircle className="h-5 w-5 shrink-0" />
        <div><p className="font-semibold">This order was cancelled</p><p className="text-xs text-red-700/80">{dateTime(when.cancelled)}{order.payment?.status === "refunded" ? " · your card payment has been refunded" : ""}</p></div>
      </div>
    );
  }

  const current = TRACK_STEPS.indexOf(order.status);
  // a step that was skipped (e.g. pending → shipped) still counts as done
  return (
    <ol className="grid grid-cols-4">
      {TRACK_STEPS.map((s, i) => {
        const done = i <= current;
        const Icon = ICONS[s];
        return (
          <li key={s} className="relative flex flex-col items-center text-center">
            {i > 0 && (
              <span className="absolute right-1/2 top-[18px] h-[3px] w-full -translate-y-1/2 bg-ink/10">
                <motion.span className="block h-full bg-moss" initial={{ width: 0 }} animate={{ width: done ? "100%" : 0 }} transition={{ delay: 0.15 * i, duration: 0.5 }} />
              </span>
            )}
            <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 * i }}
              className={cn("relative z-10 grid h-9 w-9 place-items-center rounded-full ring-4 ring-white transition-colors", done ? "bg-moss text-white" : "bg-sand text-ink/40", i === current && "shadow-[0_0_0_6px_rgba(74,103,65,0.18)]")}>
              {done && i < current ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className="h-4 w-4" />}
            </motion.span>
            <span className={cn("mt-2 text-[11px] font-semibold sm:text-xs", done ? "text-ink" : "text-muted")}>{CUSTOMER_STATUS[s]}</span>
            {!compact && <span className="text-[10px] text-muted sm:text-[11px]">{when[s] ? dateTime(when[s]) : done ? "—" : "Pending"}</span>}
          </li>
        );
      })}
    </ol>
  );
}
