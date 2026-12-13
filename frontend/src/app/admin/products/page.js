"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Boxes, Eye, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useDebounced, useFetch } from "@/lib/useFetch";
import { IconButton, PageHeader, RowSkeleton, SearchInput, Segmented, TableShell } from "@/components/admin/kit";
import ProductForm from "@/components/admin/ProductForm";
import StockModal from "@/components/admin/StockModal";
import { Badge, ConfirmDialog, EmptyState, ErrorState, Pagination, Select, StockPill } from "@/components/ui";
import { FALLBACK_IMG, date, money } from "@/lib/format";

const SORTS = [["-createdAt", "Newest"], ["name", "Name A–Z"], ["price", "Price ↑"], ["-price", "Price ↓"], ["stock", "Stock ↑"], ["-stock", "Stock ↓"]];

export default function ProductsAdminPage() {
  return <Suspense fallback={null}><ProductsAdmin /></Suspense>;
}

function ProductsAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("-createdAt");
  const [lowStock, setLowStock] = useState(false);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | { product?: object }
  const [stockFor, setStockFor] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounced(search);

  const cats = useFetch("/categories");
  const { data, loading, error, reload, setData } = useFetch("/products", {
    query: { search: q, category, status, sort, page, limit: 10, ...(lowStock && { lowStock: "true" }) },
  });

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPage(1), [q, category, status, sort, lowStock]);
  useEffect(() => {
    if (params.get("new")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm({});
      router.replace("/admin/products");
    }
    const editId = params.get("edit");
    if (editId) {
      router.replace("/admin/products");
      api(`/products/${editId}`)
        .then((res) => setForm({ product: res.data.product }))
        .catch((err) => toast.error(err.message));
    }
  }, [params, router]);

  const patchRow = (p) => setData((d) => d && { ...d, items: d.items.map((x) => (x._id === p._id ? p : x)) });

  const toggleFeatured = async (p) => {
    try {
      const res = await api(`/products/${p._id}`, { method: "PATCH", body: { isFeatured: !p.isFeatured } });
      patchRow(res.data.product);
      toast.success(res.data.product.isFeatured ? "Marked as featured" : "Removed from featured");
    } catch (err) { toast.error(err.message); }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      const res = await api(`/products/${toDelete._id}`, { method: "DELETE" });
      toast.success(res.message);
      setToDelete(null);
      reload();
    } catch (err) { toast.error(err.message); }
    finally { setDeleting(false); }
  };

  return (
    <>
      <PageHeader title="Products" subtitle={`${data?.pagination?.total ?? "…"} products in the catalogue. Create, edit, restock or remove them here.`}
        actions={<button onClick={() => setForm({})} className="btn-primary btn-sm"><Plus className="h-4 w-4" /> New product</button>} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, SKU, brand…" className="min-w-[240px] flex-1" />
        <Select value={category} onChange={(e) => setCategory(e.target.value)} className="!w-auto !rounded-xl !bg-white !py-2.5 text-sm">
          <option value="">All categories</option>
          {cats.data?.items?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} className="!w-auto !rounded-xl !bg-white !py-2.5 text-sm">
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Segmented options={["all", "active", "draft", "archived"]} value={status} onChange={setStatus} />
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold shadow-sm">
          <input type="checkbox" checked={lowStock} onChange={(e) => setLowStock(e.target.checked)} className="accent-[#b5532a]" /> Low stock only
        </label>
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <TableShell footer={<Pagination pagination={data?.pagination} onChange={setPage} />}>
          <thead className="bg-paper">
            <tr><th className="table-head">Product</th><th className="table-head">Category</th><th className="table-head">Price</th><th className="table-head">Stock</th><th className="table-head">Status</th><th className="table-head">Updated</th><th className="table-head text-right">Actions</th></tr>
          </thead>
          <tbody>
            {loading ? <RowSkeleton cols={7} /> : data.items.length === 0 ? (
              <tr><td colSpan={7}><EmptyState title="No products match" text="Adjust the filters or add a new product." action={<button onClick={() => setForm({})} className="btn-primary btn-sm">New product</button>} /></td></tr>
            ) : data.items.map((p) => {
              const low = p.stock <= p.lowStockThreshold;
              return (
                <tr key={p._id} className={`group border-t border-ink/5 transition-colors hover:bg-paper ${p.stock === 0 ? "bg-red-50/40" : low ? "bg-amber-50/40" : ""}`}>
                  <td className="table-cell">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-sand">
                        <img src={p.images?.[0] || FALLBACK_IMG} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      </div>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate font-semibold">{p.name}{p.isFeatured && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}</p>
                        <p className="text-xs text-muted">{p.sku}{p.brand ? ` · ${p.brand}` : ""}</p>
                      </div>
                    </div>
                  </td>
                  <td className="table-cell text-ink/75">{p.category?.name ?? "—"}</td>
                  <td className="table-cell"><p className="font-semibold">{money(p.price)}</p>{p.compareAtPrice > p.price && <p className="text-xs text-muted line-through">{money(p.compareAtPrice)}</p>}</td>
                  <td className="table-cell"><StockPill stock={p.stock} threshold={p.lowStockThreshold} /></td>
                  <td className="table-cell"><Badge tone={{ active: "green", draft: "neutral", archived: "red" }[p.status]} className="capitalize">{p.status}</Badge></td>
                  <td className="table-cell text-xs text-muted">{date(p.updatedAt)}</td>
                  <td className="table-cell">
                    <div className="flex justify-end gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                      <IconButton icon={Eye} label="View in store" onClick={() => window.open(`/products/${p.slug}`, "_blank")} />
                      <IconButton icon={Star} label={p.isFeatured ? "Unfeature" : "Feature"} onClick={() => toggleFeatured(p)} />
                      <IconButton icon={Boxes} label="Manage stock" tone="clay" onClick={() => setStockFor(p)} />
                      <IconButton icon={Pencil} label="Edit" onClick={() => setForm({ product: p })} />
                      <IconButton icon={Trash2} label="Delete" tone="danger" onClick={() => setToDelete(p)} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableShell>
      )}

      {form && (
        <ProductForm open key={form.product?._id ?? "new"} product={form.product} categories={cats.data?.items ?? []} onClose={() => setForm(null)}
          onSaved={(p) => (form.product ? patchRow(p) : reload())} />
      )}
      {stockFor && <StockModal product={stockFor} onClose={() => setStockFor(null)} onSaved={(p) => { patchRow(p); setStockFor(p); }} />}
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} loading={deleting} title="Delete product?" confirmLabel="Delete product"
        text={<>“<b>{toDelete?.name}</b>” will be permanently removed with its stock history. Past orders keep their own copy of the name and price.</>} />
    </>
  );
}
