"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const CartContext = createContext(null);
const KEY = "mstore_cart";

/** Same product? Match on id, or on slug so a line saved before a product was re-created still merges. */
const sameProduct = (a, b) => a._id === b._id || (!!a.slug && a.slug === b.slug);

/** Collapse duplicate lines of one product into a single line (quantities added, capped at stock). */
function mergeLines(lines) {
  const out = [];
  for (const line of lines) {
    const hit = out.find((o) => sameProduct(o, line));
    if (hit) Object.assign(hit, { _id: line._id, quantity: Math.min(hit.quantity + line.quantity, Math.max(hit.stock, line.stock)) });
    else out.push({ ...line });
  }
  return out;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setItems(mergeLines(JSON.parse(localStorage.getItem(KEY)) || []));
    } catch { /* ignore corrupt cart */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, loaded]);

  const add = useCallback((product, qty = 1, { silent = false, openDrawer = true } = {}) => {
    if (!product || product.stock <= 0) {
      toast.error("This product is out of stock");
      return;
    }
    let capped = false;
    setItems((prev) => {
      const existing = prev.find((i) => sameProduct(i, product));
      const wanted = (existing?.quantity || 0) + qty;
      const quantity = Math.min(wanted, product.stock);
      capped = wanted > product.stock;
      const line = {
        _id: product._id, name: product.name, slug: product.slug, sku: product.sku,
        price: product.price, image: product.images?.[0], stock: product.stock,
        brand: product.brand, quantity,
      };
      return existing ? mergeLines(prev.map((i) => (i === existing ? line : i))) : [...prev, line];
    });
    if (!silent) {
      if (capped) toast.warning(`Only ${product.stock} in stock — quantity adjusted`);
      else toast.success(`${product.name} added to cart`);
    }
    if (openDrawer) setOpen(true);
  }, []);

  const update = useCallback((id, quantity) => {
    setItems((prev) =>
      prev.map((i) => (i._id === id ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock)) } : i))
    );
  }, []);

  const remove = useCallback((id) => setItems((prev) => prev.filter((i) => i._id !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  /** Sync cached stock / price with fresh product data from the API. */
  const sync = useCallback((freshProducts) => {
    setItems((prev) =>
      mergeLines(prev.map((i) => {
        const p = freshProducts.find((fp) => sameProduct(i, fp));
        return p ? { ...i, _id: p._id, price: p.price, stock: p.stock, name: p.name, quantity: Math.min(i.quantity, Math.max(p.stock, 1)) } : i;
      }))
    );
  }, []);

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + i.quantity, 0);
    const subtotal = items.reduce((s, i) => s + i.quantity * i.price, 0);
    return { items, count, subtotal, add, update, remove, clear, sync, open, setOpen, loaded };
  }, [items, add, update, remove, clear, sync, open, loaded]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
};
