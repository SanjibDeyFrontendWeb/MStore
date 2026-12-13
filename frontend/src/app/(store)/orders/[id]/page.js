"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import RequireAuth from "@/components/RequireAuth";
import OrderDetail from "@/components/OrderDetail";
import { useFetch } from "@/lib/useFetch";
import { api } from "@/lib/api";
import { ConfirmDialog, ErrorState, Skeleton } from "@/components/ui";

export default function OrderPage() {
  return (
    <RequireAuth>
      <Suspense fallback={null}><Order /></Suspense>
    </RequireAuth>
  );
}

function Order() {
  const { id } = useParams();
  const params = useSearchParams();
  const { data, loading, error, reload, setData } = useFetch(`/orders/${id}`);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    setBusy(true);
    try {
      const res = await api(`/orders/${id}/cancel`, { method: "PATCH", body: { note: "Cancelled by staff" } });
      setData(res.data);
      toast.success(res.message);
      setConfirm(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-full pt-36 sm:pt-44">
      <Link href="/orders" className="group inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" /> All orders</Link>

      {params.get("placed") && data && (
        <motion.div initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="mt-6 flex items-center gap-4 rounded-3xl bg-moss p-5 text-white">
          <PartyPopper className="h-8 w-8 shrink-0" />
          <div><p className="font-display text-2xl">Order placed successfully</p><p className="text-sm text-white/80">Stock has been reserved. An admin will process it shortly.</p></div>
        </motion.div>
      )}

      {error ? <div className="mt-8"><ErrorState message={error.message} onRetry={reload} /></div> : loading ? (
        <div className="mt-8 space-y-4"><Skeleton className="h-14 w-72" /><Skeleton className="h-80 !rounded-3xl" /></div>
      ) : (
        <>
          <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">Order</p>
              <h1 className="mt-2 font-display text-5xl sm:text-6xl">{data.order.orderNumber}</h1>
            </div>
            {data.order.status === "pending" && (
              <button onClick={() => setConfirm(true)} className="btn-outline btn-sm !border-red-200 !text-red-600 hover:!bg-red-600 hover:!text-white">Cancel order</button>
            )}
          </div>
          <div className="mt-8"><OrderDetail invoicePath={`/orders/${data.order._id}/invoice`} order={data.order} /></div>
        </>
      )}

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={cancel} loading={busy} title="Cancel this order?" confirmLabel="Yes, cancel order"
        text="The order will be cancelled and all reserved units will be returned to stock. This can't be undone." />
    </div>
  );
}
