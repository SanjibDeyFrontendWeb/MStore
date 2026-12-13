"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { IconButton, PageHeader } from "@/components/admin/kit";
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Field, Input, Modal, Textarea } from "@/components/ui";
import { FALLBACK_IMG } from "@/lib/format";

export default function CategoriesAdmin() {
  const { data, loading, error, reload } = useFetch("/categories");
  const [editing, setEditing] = useState(null); // null | {} | category
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    setDeleting(true);
    try {
      const res = await api(`/categories/${toDelete._id}`, { method: "DELETE" });
      toast.success(res.message);
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(err.message); // e.g. 409 — category still has products
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader title="Categories" subtitle="Group products into departments. Inactive categories are hidden from the store."
        actions={<button onClick={() => setEditing({})} className="btn-primary btn-sm"><Plus className="h-4 w-4" /> New category</button>} />

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-64 !rounded-2xl" />)}</div>
      ) : !data.items.length ? (
        <EmptyState title="No categories yet" text="Create your first category to start adding products." action={<button onClick={() => setEditing({})} className="btn-primary">New category</button>} />
      ) : (
        <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AnimatePresence>
            {data.items.map((c, i) => (
              <motion.div key={c._id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ delay: i * 0.04 }}
                className="admin-card group overflow-hidden transition-shadow duration-500 hover:shadow-xl">
                <div className="relative h-36 overflow-hidden bg-sand">
                  <img src={c.image || FALLBACK_IMG} alt="" className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-110 ${c.isActive ? "" : "grayscale"}`} />
                  <div className="absolute right-2 top-2 flex gap-1 rounded-xl bg-white/90 p-1 opacity-0 shadow backdrop-blur transition-opacity group-hover:opacity-100 max-md:opacity-100">
                    <IconButton icon={Pencil} label="Edit" onClick={() => setEditing(c)} />
                    <IconButton icon={Trash2} label="Delete" tone="danger" onClick={() => setToDelete(c)} />
                  </div>
                  {!c.isActive && <span className="absolute left-2 top-2"><Badge tone="dark"><EyeOff className="h-3 w-3" /> Hidden</Badge></span>}
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2"><h3 className="font-display text-xl">{c.name}</h3><Badge>{c.productCount ?? 0} items</Badge></div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{c.description || "No description"}</p>
                  <p className="mt-2 text-[11px] text-muted">/{c.slug}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {editing && <CategoryForm key={editing._id ?? "new"} category={editing._id ? editing : null} onClose={() => setEditing(null)} onSaved={reload} />}
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} loading={deleting} title="Delete category?"
        text={<>“<b>{toDelete?.name}</b>” will be deleted. Categories that still contain products can’t be deleted — the API will refuse with a 409.</>} />
    </>
  );
}

function CategoryForm({ category, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: category?.name ?? "", description: category?.description ?? "", image: category?.image ?? "", isActive: category?.isActive ?? true,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const body = { name: form.name, isActive: form.isActive, image: form.image.trim(), ...(form.description.trim() && { description: form.description.trim() }) };
      const res = category
        ? await api(`/categories/${category._id}`, { method: "PATCH", body })
        : await api("/categories", { method: "POST", body });
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors(err.fields);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={category ? "Edit category" : "New category"}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button form="cat-form" loading={saving}>{category ? "Save" : "Create"}</Button></>}>
      <form id="cat-form" onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Name *" error={errors.name}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} /></Field>
        <Field label="Description" error={errors.description}><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={300} /></Field>
        <Field label="Cover image URL" error={errors.image}><Input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="https://images.unsplash.com/…" error={errors.image} /></Field>
        {form.image && <img src={form.image} alt="" className="h-36 w-full rounded-2xl object-cover" />}
        <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-ink/8 p-4 text-sm">
          <span><b>Active</b><br /><span className="text-xs text-muted">Visible in the store</span></span>
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-5 w-5 accent-[#b5532a]" />
        </label>
      </form>
    </Modal>
  );
}
