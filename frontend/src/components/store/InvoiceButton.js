"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";
import { toast } from "sonner";
import { download } from "@/lib/api";
import { Spinner } from "@/components/ui";
import { cn } from "@/lib/format";

/**
 * Downloads the order's PDF invoice.
 * path: "/customer/orders/:id/invoice" (shopper) or "/orders/:id/invoice" (team).
 */
export default function InvoiceButton({ path, orderNumber, className, variant = "button", label = "Download invoice" }) {
  const [busy, setBusy] = useState(false);
  const run = async (e) => {
    e?.stopPropagation();
    setBusy(true);
    try {
      const name = await download(path, `MStore-Invoice-${orderNumber}.pdf`);
      toast.success(`Saved ${name}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (variant === "icon") {
    return (
      <button type="button" onClick={run} disabled={busy} aria-label={`Download invoice ${orderNumber}`} title="Download invoice"
        className={cn("grid h-9 w-9 place-items-center rounded-full text-ink/60 transition hover:bg-ink/5 hover:text-ink disabled:opacity-50", className)}>
        {busy ? <Spinner className="h-4 w-4" /> : <FileDown className="h-4 w-4" />}
      </button>
    );
  }
  return (
    <button type="button" onClick={run} disabled={busy} className={cn("btn border border-ink/15 bg-white text-ink hover:border-ink disabled:opacity-60", className)}>
      {busy ? <Spinner className="h-4 w-4" /> : <FileDown className="h-4 w-4" />} {label}
    </button>
  );
}
