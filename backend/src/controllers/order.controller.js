import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { StockMovement } from '../models/StockMovement.js';
import { ApiError } from '../utils/ApiError.js';
import { isAdmin } from '../middleware/auth.js';
import { sendInvoice } from '../utils/invoice.js';
import { dateRange, escapeRegex, getPagination, getSort, paginated } from '../utils/query.js';

const TAX_RATE = 0; // set e.g. 0.18 for 18% GST
const SORTABLE = ['createdAt', 'total', 'totalItems', 'status'];

export const round2 = (n) => Math.round(n * 100) / 100;

export function makeOrderNumber() {
  const d = new Date();
  const ymd = `${d.getUTCFullYear().toString().slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `MS-${ymd}-${rand}`;
}

/** Give stock back — used for rollbacks and cancellations. */
export async function restock(lines) {
  await Promise.all(
    lines.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.quantity } }))
  );
}

/**
 * POST /api/orders — any approved user.
 *
 * THE HARD PART — stock math:
 *  1. Merge duplicate lines and load every product from the DB (prices come from the DB, never the client).
 *  2. Pre-check: if ANY line asks for more than is in stock → 400 listing every short item.
 *  3. Reserve atomically, one product at a time:
 *        updateOne({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })
 *     MongoDB applies the filter + $inc as one atomic operation on the document, so two staff
 *     racing for the last unit can't both succeed — the loser matches 0 documents.
 *  4. If any reservation fails (lost the race) → roll back the units already taken → 409.
 *  5. Only after all stock is reserved is the Order written; if that write fails we roll back too.
 */
export async function createOrder(req, res) {
  const { items, customerName, note } = req.body;
  const order = await placeOrder({
    items,
    by: req.user._id,
    build: ({ lines, subtotal, totalItems }) => {
      const tax = round2(subtotal * TAX_RATE);
      return {
        channel: 'staff',
        user: req.user._id,
        items: lines, totalItems,
        subtotal, tax, total: round2(subtotal + tax),
        customerName, note,
        statusHistory: [{ status: 'pending', by: req.user._id, note: 'Order placed' }],
      };
    },
  });
  await order.populate('user', 'name email role');
  res.status(201).json({ success: true, message: `Order ${order.orderNumber} placed`, data: { order } });
}

/**
 * Shared by staff orders and customer checkout. Runs steps 1–5 above and returns the saved order.
 * build({ lines, subtotal, totalItems }) returns the order fields; `by` (staff id) is optional.
 */
export async function placeOrder({ items, build, by, beforeCreate }) {
  // 1. merge duplicates
  const wanted = new Map();
  for (const { product, quantity } of items) wanted.set(product, (wanted.get(product) || 0) + quantity);

  const products = await Product.find({ _id: { $in: [...wanted.keys()] } });
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const missing = [...wanted.keys()].filter((id) => !byId.has(id) || byId.get(id).status !== 'active');
  if (missing.length) {
    throw ApiError.badRequest('Some products are unavailable', missing.map((id) => ({ field: id, message: 'Product not found or not available' })));
  }

  // 2. friendly pre-check
  const short = [];
  for (const [id, qty] of wanted) {
    const p = byId.get(id);
    if (p.stock < qty) short.push({ field: id, message: `${p.name}: requested ${qty}, only ${p.stock} in stock` });
  }
  if (short.length) throw ApiError.badRequest('Insufficient stock for one or more products', short);

  // 3. atomic reservation
  const reserved = [];
  for (const [id, qty] of wanted) {
    const r = await Product.updateOne({ _id: id, status: 'active', stock: { $gte: qty } }, { $inc: { stock: -qty } });
    if (r.modifiedCount !== 1) {
      await restock(reserved); // 4. rollback
      const fresh = await Product.findById(id).select('name stock');
      throw ApiError.conflict(
        `Stock changed while placing your order — ${fresh?.name ?? 'a product'} now has only ${fresh?.stock ?? 0} left`,
        [{ field: id, message: `Only ${fresh?.stock ?? 0} in stock` }]
      );
    }
    reserved.push({ product: id, quantity: qty });
  }

  // 5. write the order with price snapshots
  const lines = [...wanted].map(([id, quantity]) => {
    const p = byId.get(id);
    return {
      product: p._id, name: p.name, sku: p.sku, image: p.images?.[0],
      price: p.price, quantity, subtotal: round2(p.price * quantity),
    };
  });
  const subtotal = round2(lines.reduce((s, l) => s + l.subtotal, 0));
  const totalItems = lines.reduce((s, l) => s + l.quantity, 0);

  let order;
  try {
    const fields = build({ lines, subtotal, totalItems });
    if (beforeCreate) await beforeCreate(fields); // e.g. demo card authorisation — may throw
    order = await Order.create({ orderNumber: makeOrderNumber(), ...fields });
  } catch (err) {
    await restock(reserved);
    throw err;
  }

  // audit trail (stock after = value now in DB)
  const after = await Product.find({ _id: { $in: reserved.map((r) => r.product) } }).select('stock');
  const stockNow = new Map(after.map((p) => [p._id.toString(), p.stock]));
  await StockMovement.insertMany(
    reserved.map((r) => ({
      product: r.product, type: 'sale', quantity: -r.quantity, stockAfter: stockNow.get(r.product) ?? 0,
      order: order._id, by, note: order.channel === 'online' ? `${order.orderNumber} · online` : order.orderNumber,
    }))
  );
  return order;
}

function buildOrderFilter(q, user) {
  const filter = {};
  if (!isAdmin(user)) filter.user = user._id;
  else if (q.user) filter.user = q.user;

  if (q.status && q.status !== 'all') filter.status = q.status;
  if (q.channel && q.channel !== 'all') filter.channel = q.channel === 'online' ? 'online' : { $ne: 'online' };
  const range = dateRange(q.from, q.to);
  if (range) filter.createdAt = range;
  if (q.search) {
    const rx = { $regex: escapeRegex(q.search), $options: 'i' };
    filter.$or = [{ orderNumber: rx }, { customerName: rx }, { 'items.name': rx }];
  }
  return filter;
}

/**
 * GET /api/orders?page=&limit=&search=&status=&from=&to=&sort=
 * Staff → only their own orders. Admin → all orders + revenue summary for the filter.
 */
export async function listOrders(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = buildOrderFilter(req.query, req.user);
  if (filter.user && typeof filter.user === 'string') {
    if (!mongoose.isValidObjectId(filter.user)) throw ApiError.badRequest('Invalid user id');
    filter.user = new mongoose.Types.ObjectId(filter.user);
  }

  const [items, total, summaryAgg] = await Promise.all([
    Order.find(filter).sort(getSort(req.query.sort, SORTABLE)).skip(skip).limit(limit).populate('user', 'name email role').populate('customer', 'name email phone'),
    Order.countDocuments(filter),
    Order.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          revenue: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$total', 0] } },
          units: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$totalItems', 0] } },
        },
      },
    ]),
  ]);

  const summary = summaryAgg[0] ? { orders: summaryAgg[0].orders, revenue: round2(summaryAgg[0].revenue), units: summaryAgg[0].units } : { orders: 0, revenue: 0, units: 0 };
  res.json({ success: true, data: { ...paginated(items, total, { page, limit }), summary } });
}

/** GET /api/orders/revenue/daily?from=&to= — admin. Daily revenue totals (MongoDB aggregation). */
export async function dailyRevenue(req, res) {
  const days = Math.min(366, Math.max(1, parseInt(req.query.days, 10) || 14));
  let range = dateRange(req.query.from, req.query.to);
  if (!range) {
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - (days - 1));
    range = { $gte: start };
  }

  const rows = await Order.aggregate([
    { $match: { createdAt: range, status: { $ne: 'cancelled' } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$total' },
        orders: { $sum: 1 },
        units: { $sum: '$totalItems' },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: '$_id', revenue: { $round: ['$revenue', 2] }, orders: 1, units: 1 } },
  ]);

  // fill gaps so charts get a continuous series
  const start = new Date(range.$gte ?? rows[0]?.date ?? Date.now());
  const end = new Date(range.$lte ?? Date.now());
  const map = new Map(rows.map((r) => [r.date, r]));
  const series = [];
  for (let d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())); d <= end && series.length < 400; d.setUTCDate(d.getUTCDate() + 1)) {
    const key = d.toISOString().slice(0, 10);
    series.push(map.get(key) ?? { date: key, revenue: 0, orders: 0, units: 0 });
  }

  const totalRevenue = round2(series.reduce((s, r) => s + r.revenue, 0));
  res.json({ success: true, data: { items: series, totalRevenue } });
}

async function findAccessibleOrder(id, user) {
  const order = await Order.findById(id)
    .populate('user', 'name email role phone')
    .populate('customer', 'name email phone')
    .populate('items.product', 'name slug images stock status')
    .populate('statusHistory.by', 'name role');
  if (!order) throw ApiError.notFound('Order not found');
  if (!isAdmin(user) && order.user?._id.toString() !== user._id.toString()) {
    throw ApiError.forbidden('You can only view your own orders');
  }
  return order;
}

/** GET /api/orders/:id — owner or admin. */
export async function getOrder(req, res) {
  const order = await findAccessibleOrder(req.params.id, req.user);
  res.json({ success: true, data: { order } });
}

const TRANSITIONS = {
  pending: ['processing', 'shipped', 'completed', 'cancelled'],
  processing: ['shipped', 'completed', 'cancelled'],
  shipped: ['completed'], // once it has left the store it can only be delivered
  completed: [],
  cancelled: [],
};

/**
 * Shared status change. The status filter in findOneAndUpdate makes the
 * transition atomic → an order can be cancelled (and restocked) only once.
 */
export async function transition(order, nextStatus, user, note) {
  if (!TRANSITIONS[order.status].includes(nextStatus)) {
    throw ApiError.badRequest(`Cannot change an order from "${order.status}" to "${nextStatus}"`);
  }
  // payment follows the order: COD is collected on delivery, a paid card order is refunded on cancel
  const set = { status: nextStatus };
  if (order.payment?.method === 'cod' && nextStatus === 'completed') Object.assign(set, { 'payment.status': 'paid', 'payment.paidAt': new Date() });
  if (nextStatus === 'cancelled' && order.payment) set['payment.status'] = order.payment.status === 'paid' ? 'refunded' : 'failed';

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    { $set: set, $push: { statusHistory: { status: nextStatus, by: user?._id, note } } },
    { returnDocument: 'after' }
  );
  if (!updated) throw ApiError.conflict('Order was updated by someone else — refresh and try again');

  if (nextStatus === 'cancelled') {
    const lines = order.items.map((i) => ({ product: i.product?._id ?? i.product, quantity: i.quantity }));
    await restock(lines);
    const after = await Product.find({ _id: { $in: lines.map((l) => l.product) } }).select('stock');
    const stockNow = new Map(after.map((p) => [p._id.toString(), p.stock]));
    const existing = lines.filter((l) => stockNow.has(l.product.toString()));
    if (existing.length) {
      await StockMovement.insertMany(existing.map((l) => ({
        product: l.product, type: 'return', quantity: l.quantity, stockAfter: stockNow.get(l.product.toString()),
        order: order._id, by: user?._id, note: `${order.orderNumber} cancelled`,
      })));
    }
  }
  return updated;
}

/** PATCH /api/orders/:id/status — admin. */
export async function updateOrderStatus(req, res) {
  const order = await findAccessibleOrder(req.params.id, req.user);
  await transition(order, req.body.status, req.user, req.body.note);
  const fresh = await findAccessibleOrder(req.params.id, req.user);
  res.json({ success: true, message: `Order marked ${req.body.status}`, data: { order: fresh } });
}

/** PATCH /api/orders/:id/cancel — owner (while pending) or admin. Restores stock. */
export async function cancelOrder(req, res) {
  const order = await findAccessibleOrder(req.params.id, req.user);
  if (!isAdmin(req.user) && order.status !== 'pending') {
    throw ApiError.badRequest('Only pending orders can be cancelled — contact an admin');
  }
  await transition(order, 'cancelled', req.user, req.body?.note || 'Cancelled');
  const fresh = await findAccessibleOrder(req.params.id, req.user);
  res.json({ success: true, message: 'Order cancelled and stock restored', data: { order: fresh } });
}

/** GET /api/orders/:id/invoice — owner or admin. PDF download. */
export async function orderInvoice(req, res) {
  const order = await findAccessibleOrder(req.params.id, req.user);
  sendInvoice(res, order);
}
