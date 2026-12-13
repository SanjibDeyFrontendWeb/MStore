"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, PackagePlus, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { Badge, Button, Field, Input, Modal, StockPill } from "@/components/ui";
import { FALLBACK_IMG, cn, dateTime } from "@/lib/format";

const TYPE_TONE = { initial: "neutral", restock: "green", adjustment: "blue", sale: "clay", return: "violet" };

export default function StockModal({ product, onClose, onSaved }) {
  const [type, setType] = useState("restock");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const history = useFetch(product ? `/products/${product._id}/stock-movements` : null, { query: { limit: 8 }, skip: !product });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const res = await api(`/products/${product._id}/stock`, {
        method: "POST",
        body: { type, quantity: Number(quantity), ...(note.trim() && { note: note.trim() }) },
      });
      toast.success(res.message);
      onSaved?.(res.data.product);
      setQuantity("");
      setNote("");
      history.reload();
    } catch (err) {
      setErrors(err.fields);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!product) return null;
  const q = Number(quantity) || 0;
  const after = product.stock + q;

  return (
    <Modal open={!!product} onClose={onClose} size="lg" title="Manage stock" subtitle={`${product.name} · ${product.sku}`}>
      <div className="grid gap-8 md:grid-cols-[1fr_1fr]">
        <form onSubmit={submit} className="space-y-5">
          <div className="flex items-center gap-4 rounded-2xl bg-sand/60 p-4">
            <img src={product.images?.[0] || FALLBACK_IMG} alt="" className="h-14 w-14 rounded-xl object-cover" />
            <div><p className="text-xs text-muted">Current stock</p><p className="font-display text-3xl">{product.stock}</p></div>
            <div className="ml-auto"><StockPill stock={product.stock} threshold={product.lowStockThreshold} /></div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[["restock", "Restock", PackagePlus, "Add received units"], ["adjustment", "Adjust", SlidersHorizontal, "Correct a count (±)"]].map(([v, l, Icon, d]) => (
              <button type="button" key={v} onClick={() => setType(v)} className={cn("rounded-2xl border-2 p-3 text-left transition", type === v ? "border-ink bg-ink text-canvas" : "border-ink/10 hover:border-ink/30")}>
                <Icon className="h-5 w-5" /><p className="mt-2 text-sm font-semibold">{l}</p><p className={cn("text-[11px]", type === v ? "text-canvas/60" : "text-muted")}>{d}</p>
              </button>
            ))}
          </div>

          <Field label={type === "restock" ? "Units received" : "Change (use − to remove)"} error={errors.quantity}>
            <Input type="number" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder={type === "restock" ? "e.g. 24" : "e.g. -2"} error={errors.quantity} />
          </Field>
          <Field label="Note" error={errors.note}><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={type === "restock" ? "Supplier delivery #…" : "Damaged / recount…"} maxLength={200} /></Field>

          {q !== 0 && (
            <p className={cn("rounded-xl px-4 py-3 text-sm", after < 0 ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800")}>
              {after < 0 ? `Not possible — stock can't go below zero (max removable: ${product.stock}).` : <>Stock will go from <b>{product.stock}</b> → <b>{after}</b></>}
            </p>
          )}
          <Button className="w-full" loading={saving} disabled={!q || after < 0}>Apply stock change</Button>
        </form>

        <div>
          <p className="field-label">Recent movements</p>
          <ul className="mt-2 max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {history.loading && Array.from({ length: 4 }).map((_, i) => <li key={i} className="skeleton h-14" />)}
            {history.data?.items?.map((m) => (
              <li key={m._id} className="flex items-center gap-3 rounded-xl border border-ink/6 p-3">
                <span className={cn("grid h-8 w-8 place-items-center rounded-lg", m.quantity > 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600")}>
                  {m.quantity > 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><Badge tone={TYPE_TONE[m.type]} className="capitalize">{m.type}</Badge><span className="text-sm font-bold">{m.quantity > 0 ? "+" : ""}{m.quantity}</span></div>
                  <p className="mt-0.5 truncate text-[11px] text-muted">{dateTime(m.createdAt)} · {m.by?.name ?? "system"}{m.note ? ` · ${m.note}` : ""}</p>
                </div>
                <span className="text-xs text-muted">→ {m.stockAfter}</span>
              </li>
            ))}
            {history.data && !history.data.items.length && <li className="py-6 text-center text-sm text-muted">No stock movements yet</li>}
          </ul>
        </div>
      </div>
    </Modal>
  );
}
