import mongoose from 'mongoose';
import { Customer } from '../models/Customer.js';
import { Order } from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { issueTokens, verifyRefreshToken } from '../utils/tokens.js';
import { assertEmailPhoneAvailable } from '../utils/uniqueness.js';
import { sendInvoice } from '../utils/invoice.js';
import { STATES, statesForPin } from '../utils/india.js';
import { escapeRegex, getPagination, getSort, paginated } from '../utils/query.js';
import { placeOrder, round2, transition } from './order.controller.js';

// Same numbers are shown in the cart / checkout UI (frontend/src/lib/india.js).
export const FREE_SHIPPING_MIN = 2999;
export const SHIPPING_FEE = 99;
export const shippingFor = (subtotal) => (subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE);

const blockedGuard = (c) => {
  if (c.status === 'blocked') throw ApiError.forbidden('Your account has been blocked. Please contact support.');
};

// =============================== account ===============================

/** POST /api/customer/register — public. Shoppers are active straight away and get a session. */
export async function register(req, res) {
  const { name, email, phone, password } = req.body;
  await assertEmailPhoneAvailable({ email, phone, model: Customer });
  const customer = await Customer.create({ name, email, phone, password, lastLoginAt: new Date() });
  res.status(201).json({
    success: true,
    message: `Welcome to MStore, ${customer.name.split(' ')[0]}!`,
    data: { user: customer, ...issueTokens(customer, 'customer') },
  });
}

/** POST /api/customer/login — public. */
export async function login(req, res) {
  const customer = await Customer.findOne({ email: req.body.email }).select('+password +tokenVersion');
  if (!customer || !(await customer.comparePassword(req.body.password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  blockedGuard(customer);
  customer.lastLoginAt = new Date();
  await customer.save({ validateModifiedOnly: true });
  res.json({ success: true, message: `Welcome back, ${customer.name.split(' ')[0]}!`, data: { user: customer, ...issueTokens(customer, 'customer') } });
}

/** POST /api/customer/refresh — public. Rotates the pair. */
export async function refresh(req, res) {
  let payload;
  try {
    payload = verifyRefreshToken(req.body.refreshToken);
  } catch {
    throw ApiError.unauthorized('Refresh token is invalid or expired — please log in again');
  }
  if (payload.kind !== 'customer') throw ApiError.unauthorized('Refresh token is not for a customer account');
  const customer = await Customer.findById(payload.sub).select('+tokenVersion');
  if (!customer || customer.tokenVersion !== payload.tv) throw ApiError.unauthorized('Refresh token has been revoked — please log in again');
  blockedGuard(customer);
  res.json({ success: true, data: { user: customer, ...issueTokens(customer, 'customer') } });
}

/** POST /api/customer/logout — revokes every refresh token of this customer. */
export async function logout(req, res) {
  await Customer.updateOne({ _id: req.customer._id }, { $inc: { tokenVersion: 1 } });
  res.json({ success: true, message: 'Signed out' });
}

/** GET /api/customer/me */
export async function me(req, res) {
  res.json({ success: true, data: { user: req.customer } });
}

/** PATCH /api/customer/me — name / phone. */
export async function updateMe(req, res) {
  const { name, phone } = req.body;
  if (phone) await assertEmailPhoneAvailable({ phone, excludeId: req.customer._id, model: Customer });
  if (name !== undefined) req.customer.name = name;
  if (phone !== undefined) req.customer.phone = phone;
  await req.customer.save();
  res.json({ success: true, message: 'Profile updated', data: { user: req.customer } });
}

/** PATCH /api/customer/change-password — old sessions are revoked, a fresh pair is returned. */
export async function changePassword(req, res) {
  const customer = await Customer.findById(req.customer._id).select('+password +tokenVersion');
  if (!(await customer.comparePassword(req.body.currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect', [{ field: 'currentPassword', message: 'Current password is incorrect' }]);
  }
  customer.password = req.body.newPassword;
  customer.tokenVersion += 1;
  await customer.save();
  res.json({ success: true, message: 'Password changed', data: { user: customer, ...issueTokens(customer, 'customer') } });
}

// =============================== checkout ===============================

function cardBrand(n) {
  if (/^4/.test(n)) return 'Visa';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(n)) return 'Mastercard';
  if (/^3[47]/.test(n)) return 'American Express';
  if (/^(60|65|81|82|508)/.test(n)) return 'RuPay';
  return 'Card';
}

/**
 * POST /api/customer/orders — checkout.
 * Stock is reserved atomically (shared with staff orders). The demo card is "authorised" after
 * stock is reserved; a decline rolls the reservation back. Card numbers are never stored.
 */
export async function checkout(req, res) {
  const { items, shippingAddress, billingSameAsShipping, billingAddress, payment, note } = req.body;
  const c = req.customer;

  let paymentRecord;
  const order = await placeOrder({
    items,
    build: ({ lines, subtotal, totalItems }) => {
      const shippingFee = shippingFor(subtotal);
      return {
        channel: 'online',
        customer: c._id,
        items: lines, totalItems,
        subtotal, tax: 0, shippingFee, total: round2(subtotal + shippingFee),
        customerName: shippingAddress.fullName,
        note,
        shippingAddress,
        billingAddress: billingSameAsShipping ? shippingAddress : billingAddress,
        statusHistory: [{ status: 'pending', note: payment.method === 'cod' ? 'Order placed · Cash on Delivery' : 'Order placed · paid by card' }],
      };
    },
    beforeCreate: async (fields) => {
      if (payment.method === 'cod') {
        paymentRecord = { method: 'cod', status: 'pending' };
      } else {
        const n = payment.card.number;
        // demo decline card, so the failure path can be shown
        if (n === '4000000000000002') throw new ApiError(402, 'Your card was declined (demo). Try another card or Cash on Delivery.', [{ field: 'payment.card.number', message: 'Card declined' }]);
        paymentRecord = {
          method: 'card', status: 'paid', paidAt: new Date(),
          cardBrand: cardBrand(n), cardLast4: n.slice(-4),
          transactionId: `DEMO-${Date.now().toString(36).toUpperCase()}`,
        };
      }
      fields.payment = paymentRecord;
    },
  });

  res.status(201).json({ success: true, message: `Order ${order.orderNumber} placed`, data: { order } });
}

async function findMyOrder(id, customer) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('id is not a valid id');
  const order = await Order.findOne({ _id: id, customer: customer._id })
    .populate('items.product', 'name slug images stock status price brand sku')
    .populate('statusHistory.by', 'name role');
  // 404 (not 403) for other people's orders — doesn't reveal that the id exists
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

/** GET /api/customer/orders?status=&search=&page= — the customer's own orders. */
export async function listMyOrders(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = { customer: req.customer._id };
  if (req.query.status === 'active') filter.status = { $in: ['pending', 'processing', 'shipped'] };
  else if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  if (req.query.search) filter.$or = [{ orderNumber: { $regex: escapeRegex(req.query.search), $options: 'i' } }, { 'items.name': { $regex: escapeRegex(req.query.search), $options: 'i' } }];

  const [items, total] = await Promise.all([
    Order.find(filter).sort(getSort(req.query.sort, ['createdAt', 'total'])).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(items, total, { page, limit }) });
}

/** GET /api/customer/summary — numbers for the account dashboard. */
export async function summary(req, res) {
  const id = req.customer._id;
  const [agg, recent, lastAddress] = await Promise.all([
    Order.aggregate([
      { $match: { customer: id } },
      { $group: { _id: '$status', count: { $sum: 1 }, spent: { $sum: '$total' }, units: { $sum: '$totalItems' } } },
    ]),
    Order.find({ customer: id }).sort({ createdAt: -1 }).limit(4),
    Order.findOne({ customer: id }).sort({ createdAt: -1 }).select('shippingAddress billingAddress'),
  ]);
  const by = Object.fromEntries(agg.map((r) => [r._id, r]));
  const sum = (key, statuses) => statuses.reduce((s, st) => s + (by[st]?.[key] ?? 0), 0);
  const live = ['pending', 'processing', 'shipped', 'completed'];
  res.json({
    success: true,
    data: {
      stats: {
        orders: sum('count', [...live, 'cancelled']),
        active: sum('count', ['pending', 'processing', 'shipped']),
        delivered: sum('count', ['completed']),
        cancelled: sum('count', ['cancelled']),
        spent: round2(sum('spent', live)),
        units: sum('units', live),
      },
      recent,
      lastAddress: lastAddress?.shippingAddress ?? null,
      lastBilling: lastAddress?.billingAddress ?? null,
    },
  });
}

/** GET /api/customer/orders/:id */
export async function getMyOrder(req, res) {
  res.json({ success: true, data: { order: await findMyOrder(req.params.id, req.customer) } });
}

/** PATCH /api/customer/orders/:id/cancel — only while the order is still pending. Restocks. */
export async function cancelMyOrder(req, res) {
  const order = await findMyOrder(req.params.id, req.customer);
  if (order.status !== 'pending') throw ApiError.badRequest('This order is already being prepared and can no longer be cancelled');
  await transition(order, 'cancelled', null, 'Cancelled by customer');
  res.json({ success: true, message: 'Order cancelled', data: { order: await findMyOrder(req.params.id, req.customer) } });
}

/** GET /api/customer/orders/:id/invoice — PDF. */
export async function myInvoice(req, res) {
  sendInvoice(res, await findMyOrder(req.params.id, req.customer));
}

// =============================== PIN code ===============================

const pinCache = new Map();

/**
 * GET /api/pincode/:pin — public. State from the built-in PIN table (instant, offline),
 * plus city/district from India Post's public API when it answers within 2.5 s.
 */
export async function pincode(req, res) {
  const pin = req.params.pin;
  const states = statesForPin(pin);
  if (!states.length) throw ApiError.badRequest('This PIN code is not serviceable', [{ field: 'pincode', message: 'This PIN code is not serviceable' }]);

  if (!pinCache.has(pin)) {
    let info = null;
    try {
      const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: AbortSignal.timeout(2500) });
      const [body] = await r.json();
      const po = body?.Status === 'Success' ? body.PostOffice?.[0] : null;
      if (po) {
        const state = STATES.find((s) => s.toLowerCase() === String(po.State).toLowerCase());
        info = { city: po.District, district: po.District, area: po.Name, state };
      }
    } catch { /* offline / slow → state from the table is enough */ }
    pinCache.set(pin, info);
    if (pinCache.size > 2000) pinCache.delete(pinCache.keys().next().value);
  }
  const info = pinCache.get(pin);
  const state = info?.state && states.includes(info.state) ? info.state : states[0];
  res.json({ success: true, data: { pincode: pin, state, states, city: info?.city ?? null, area: info?.area ?? null, source: info ? 'india-post' : 'pin-table' } });
}

// =============================== admin: customers ===============================

/** GET /api/customers?search=&status=&page= — admin. Includes order count + lifetime spend. */
export async function listCustomers(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = {};
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  if (req.query.search) {
    const rx = { $regex: escapeRegex(req.query.search), $options: 'i' };
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const [items, total, counts] = await Promise.all([
    Customer.find(filter).sort(getSort(req.query.sort, ['createdAt', 'name', 'lastLoginAt'])).skip(skip).limit(limit).lean({ virtuals: false }),
    Customer.countDocuments(filter),
    Customer.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  const stats = await Order.aggregate([
    { $match: { customer: { $in: items.map((c) => c._id) } } },
    { $group: { _id: '$customer', orders: { $sum: 1 }, spent: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$total', 0] } }, lastOrderAt: { $max: '$createdAt' } } },
  ]);
  const byId = new Map(stats.map((s) => [s._id.toString(), s]));
  const rows = items.map(({ password, tokenVersion, phoneKey, __v, ...c }) => {
    const s = byId.get(c._id.toString());
    return { ...c, role: 'customer', orders: s?.orders ?? 0, spent: round2(s?.spent ?? 0), lastOrderAt: s?.lastOrderAt ?? null };
  });
  res.json({ success: true, data: { ...paginated(rows, total, { page, limit }), statusCounts: Object.fromEntries(counts.map((c) => [c._id, c.count])) } });
}

/** GET /api/customers/:id — admin. */
export async function getCustomer(req, res) {
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw ApiError.notFound('Customer not found');
  const [orders, [stats]] = await Promise.all([
    Order.find({ customer: customer._id }).sort({ createdAt: -1 }).limit(10).select('orderNumber total status createdAt totalItems payment.method'),
    Order.aggregate([
      { $match: { customer: customer._id, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, orders: { $sum: 1 }, spent: { $sum: '$total' }, units: { $sum: '$totalItems' } } },
    ]),
  ]);
  res.json({ success: true, data: { customer, orders, stats: stats ?? { orders: 0, spent: 0, units: 0 } } });
}

/** PATCH /api/customers/:id/status — admin. Blocking signs the customer out everywhere. */
export async function updateCustomerStatus(req, res) {
  const customer = await Customer.findById(req.params.id).select('+tokenVersion');
  if (!customer) throw ApiError.notFound('Customer not found');
  if (req.body.status === 'blocked' && customer.status !== 'blocked') customer.tokenVersion += 1;
  customer.status = req.body.status;
  await customer.save();
  res.json({ success: true, message: `${customer.name} ${req.body.status === 'blocked' ? 'blocked' : 'reactivated'}`, data: { customer } });
}
