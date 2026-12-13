"use client";

import { useState } from "react";
import { ImagePlus, Shuffle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { FALLBACK_IMG } from "@/lib/format";

const SAMPLE_IMAGES = [
  "1523275335684-37898b6baf30", "1505740420928-5e560c06d30e", "1600185365483-26d7a4cc7519", "1526170375885-4d8ecf77b99f",
  "1572635196237-14b3f281503f", "1491553895911-0055eca6402d", "1546868871-7041f2a55e12", "1517336714731-489689fd1ca8",
  "1521572163474-6864f9cf17ab", "1556821840-3a63f95609a7", "1514228742587-6b1558fcca3d", "1555041469-a586c61ea9bc",
  "1563170351-be82bc888aa4", "1556228578-8c89e6adf883", "1544947950-fa07a98d237f", "1495474472287-4d71bcdd2085",
].map((id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`);

const empty = {
  name: "", sku: "", brand: "", category: "", price: "", compareAtPrice: "", stock: "0",
  lowStockThreshold: "10", status: "active", isFeatured: false, images: [""], tags: "", description: "",
};

function toForm(p) {
  if (!p) return empty;
  return {
    name: p.name, sku: p.sku, brand: p.brand || "", category: p.category?._id || p.category || "",
    price: String(p.price), compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : "", stock: String(p.stock),
    lowStockThreshold: String(p.lowStockThreshold ?? 10), status: p.status, isFeatured: !!p.isFeatured,
    images: p.images?.length ? p.images : [""], tags: (p.tags || []).join(", "), description: p.description || "",
  };
}

export default function ProductForm({ open, onClose, product, categories, onSaved }) {
  const editing = !!product;
  const [form, setForm] = useState(() => toForm(product));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e }));
  const setImage = (i, v) => setForm((f) => ({ ...f, images: f.images.map((x, j) => (j === i ? v : x)) }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = {
      name: form.name, sku: form.sku, category: form.category, status: form.status, isFeatured: form.isFeatured,
      price: form.price === "" ? undefined : Number(form.price),
      stock: form.stock === "" ? undefined : Number(form.stock),
      lowStockThreshold: Number(form.lowStockThreshold || 0),
      images: form.images.map((s) => s.trim()).filter(Boolean),
      tags: form.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
      ...(form.brand.trim() && { brand: form.brand.trim() }),
      ...(form.description.trim() && { description: form.description.trim() }),
      compareAtPrice: form.compareAtPrice === "" ? null : Number(form.compareAtPrice),
    };
    try {
      const res = editing
        ? await api(`/products/${product._id}`, { method: "PATCH", body })
        : await api("/products", { method: "POST", body });
      toast.success(res.message);
      onSaved?.(res.data.product);
      onClose();
    } catch (err) {
      setErrors(err.fields);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const preview = form.images.find((s) => s.trim()) || FALLBACK_IMG;

  return (
    <Modal open={open} onClose={onClose} size="xl" title={editing ? "Edit product" : "New product"} subtitle={editing ? `SKU ${product.sku}` : "Add a product to the catalogue. Opening stock is logged in the stock history."}
      footer={<><Button variant="ghost" type="button" onClick={onClose}>Cancel</Button><Button form="product-form" loading={saving}>{editing ? "Save changes" : "Create product"}</Button></>}>
      <form id="product-form" onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_280px]" noValidate>
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Product name *" error={errors.name} className="sm:col-span-2"><Input value={form.name} onChange={set("name")} error={errors.name} placeholder="e.g. Aurora Wireless Headphones" /></Field>
            <Field label="SKU *" error={errors.sku}><Input value={form.sku} onChange={set("sku")} error={errors.sku} placeholder="MS-2001" className="uppercase" /></Field>
            <Field label="Brand" error={errors.brand}><Input value={form.brand} onChange={set("brand")} placeholder="Brand name" /></Field>
            <Field label="Category *" error={errors.category}>
              <Select value={form.category} onChange={set("category")} error={errors.category}>
                <option value="">Select category…</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}{c.isActive ? "" : " (inactive)"}</option>)}
              </Select>
            </Field>
            <Field label="Status" error={errors.status}>
              <Select value={form.status} onChange={set("status")}>
                <option value="active">Active — visible in store</option>
                <option value="draft">Draft — hidden</option>
                <option value="archived">Archived — hidden</option>
              </Select>
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-4">
            <Field label="Price (₹) *" error={errors.price}><Input type="number" min="0" step="0.01" value={form.price} onChange={set("price")} error={errors.price} /></Field>
            <Field label="Compare-at (₹)" error={errors.compareAtPrice} hint="Shows a strike-through"><Input type="number" min="0" step="0.01" value={form.compareAtPrice} onChange={set("compareAtPrice")} /></Field>
            <Field label={editing ? "Stock qty" : "Opening stock *"} error={errors.stock} hint={editing ? "Change logs an adjustment" : undefined}><Input type="number" min="0" step="1" value={form.stock} onChange={set("stock")} error={errors.stock} /></Field>
            <Field label="Low-stock alert" error={errors.lowStockThreshold} hint="Highlight at or below"><Input type="number" min="0" step="1" value={form.lowStockThreshold} onChange={set("lowStockThreshold")} /></Field>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="field-label !mb-0">Images (URLs, max 6)</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => setForm((f) => ({ ...f, images: [...f.images.filter(Boolean), SAMPLE_IMAGES[Math.floor(Math.random() * SAMPLE_IMAGES.length)]].slice(0, 6) }))} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-clay hover:bg-clay-soft"><Shuffle className="h-3.5 w-3.5" /> Sample image</button>
                <button type="button" disabled={form.images.length >= 6} onClick={() => setForm((f) => ({ ...f, images: [...f.images, ""] }))} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold hover:bg-ink/5 disabled:opacity-30"><ImagePlus className="h-3.5 w-3.5" /> Add URL</button>
              </div>
            </div>
            <div className="space-y-2">
              {form.images.map((src, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-sand">{src && <img src={src} alt="" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.opacity = 0.2; }} />}</div>
                  <Input value={src} onChange={(e) => setImage(i, e.target.value)} placeholder="https://images.unsplash.com/…" error={errors[`images.${i}`]} />
                  <button type="button" onClick={() => setForm((f) => ({ ...f, images: f.images.length > 1 ? f.images.filter((_, j) => j !== i) : [""] }))} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-ink/40 hover:bg-red-50 hover:text-red-600" aria-label="Remove image"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
            {Object.keys(errors).filter((k) => k.startsWith("images")).map((k) => <p key={k} className="mt-1 text-xs text-red-600">{errors[k]}</p>)}
          </div>

          <Field label="Tags" hint="Comma separated, e.g. audio, wireless"><Input value={form.tags} onChange={set("tags")} /></Field>
          <Field label="Description" error={errors.description}><Textarea value={form.description} onChange={set("description")} rows={4} /></Field>
        </div>

        <div className="space-y-4">
          <p className="field-label">Live preview</p>
          <div className="overflow-hidden rounded-2xl border border-ink/8 bg-paper">
            <div className="aspect-[4/5] bg-sand"><img src={preview} alt="" className="h-full w-full object-cover" /></div>
            <div className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">{form.brand || "Brand"}</p>
              <p className="font-semibold">{form.name || "Product name"}</p>
              <p className="mt-1 font-bold">₹{Number(form.price || 0).toLocaleString("en-IN")}</p>
            </div>
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-ink/8 p-4 text-sm">
            <span><b>Featured</b><br /><span className="text-xs text-muted">Show on the home page</span></span>
            <input type="checkbox" checked={form.isFeatured} onChange={set("isFeatured")} className="h-5 w-5 accent-[#b5532a]" />
          </label>
        </div>
      </form>
    </Modal>
  );
}
