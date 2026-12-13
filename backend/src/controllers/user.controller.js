import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { assertEmailPhoneAvailable } from '../utils/uniqueness.js';
import { escapeRegex, getPagination, getSort, paginated } from '../utils/query.js';

const SORTABLE = ['createdAt', 'name', 'email', 'role', 'status', 'lastLoginAt'];

/**
 * Permission matrix:
 *  - superadmin → can manage admins + staff (never another superadmin, never themself);
 *                 the ONLY role that can approve (or un-block) an account
 *  - admin      → can manage staff only, and can't approve anyone
 *  - superadmin accounts are read-only here: no edit / status / delete, and email + password
 *    are never editable through /api/users for anyone
 */
function assertCanManage(actor, target) {
  if (actor._id.equals(target._id)) throw ApiError.forbidden('You cannot change your own account here — use your profile page');
  if (target.role === 'superadmin') throw ApiError.forbidden('The super admin account cannot be modified');
  if (actor.role === 'admin' && target.role !== 'staff') throw ApiError.forbidden('Admins can only manage staff accounts');
}

function assertCanApprove(actor) {
  if (actor.role !== 'superadmin') throw ApiError.forbidden('Only the super admin can approve accounts');
}

function assertCanAssignRole(actor, role) {
  if (!role) return;
  if (role === 'superadmin') throw ApiError.forbidden('The superadmin role cannot be assigned');
  if (role === 'admin' && actor.role !== 'superadmin') throw ApiError.forbidden('Only the super admin can create or promote admins');
}

/** GET /api/users?page=&limit=&search=&role=&status=&sort= — admin. */
export async function listUsers(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = {};
  if (req.query.role && req.query.role !== 'all') filter.role = req.query.role;
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  if (req.query.search) {
    const rx = { $regex: escapeRegex(req.query.search), $options: 'i' };
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }

  const [items, total, counts] = await Promise.all([
    User.find(filter).sort(getSort(req.query.sort, SORTABLE)).skip(skip).limit(limit).populate('approvedBy', 'name'),
    User.countDocuments(filter),
    User.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const statusCounts = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  res.json({ success: true, data: { ...paginated(items, total, { page, limit }), statusCounts } });
}

/** GET /api/users/:id — admin. Includes order stats for that user. */
export async function getUser(req, res) {
  const user = await User.findById(req.params.id).populate('approvedBy', 'name email');
  if (!user) throw ApiError.notFound('User not found');

  const [stats] = await Order.aggregate([
    { $match: { user: user._id, status: { $ne: 'cancelled' } } },
    { $group: { _id: null, orders: { $sum: 1 }, spent: { $sum: '$total' }, units: { $sum: '$totalItems' } } },
  ]);
  const recentOrders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(5)
    .select('orderNumber total status createdAt totalItems');

  res.json({ success: true, data: { user, stats: stats ?? { orders: 0, spent: 0, units: 0 }, recentOrders } });
}

/**
 * POST /api/users — admin (staff only) / superadmin (staff or admin).
 * Super admin-created accounts are approved straight away; admin-created ones start as pending
 * until the super admin approves them.
 */
export async function createUser(req, res) {
  const role = req.body.role || 'staff';
  assertCanAssignRole(req.user, role);
  await assertEmailPhoneAvailable({ email: req.body.email, phone: req.body.phone });

  const status = req.body.status || (req.user.role === 'superadmin' ? 'approved' : 'pending');
  if (status === 'approved') assertCanApprove(req.user);
  const user = await User.create({
    ...req.body, role, status,
    ...(status === 'approved' ? { approvedBy: req.user._id, approvedAt: new Date() } : {}),
  });
  const label = role === 'admin' ? 'Admin' : 'Staff';
  const message = status === 'pending' ? `${label} account created — waiting for super admin approval` : `${label} account created`;
  res.status(201).json({ success: true, message, data: { user } });
}

/** PATCH /api/users/:id — admin. Edit name / phone / role / status. */
export async function updateUser(req, res) {
  const target = await User.findById(req.params.id).select('+tokenVersion');
  if (!target) throw ApiError.notFound('User not found');
  assertCanManage(req.user, target);
  assertCanAssignRole(req.user, req.body.role);

  const { name, phone, role, status } = req.body;
  if (phone) await assertEmailPhoneAvailable({ phone, excludeId: target._id });
  if (name !== undefined) target.name = name;
  if (phone !== undefined) target.phone = phone;
  if (role !== undefined) target.role = role;
  if (status !== undefined) applyStatus(target, status, req.user);

  await target.save();
  res.json({ success: true, message: 'User updated', data: { user: target } });
}

function applyStatus(target, status, actor) {
  if (status === 'approved' && target.status !== 'approved') {
    assertCanApprove(actor);
    target.approvedBy = actor._id;
    target.approvedAt = new Date();
  }
  if (status === 'blocked' && target.status !== 'blocked') target.tokenVersion += 1; // kill sessions
  target.status = status;
}

/** PATCH /api/users/:id/status — admin. { status: 'approved' | 'blocked' | 'pending' } */
export async function updateUserStatus(req, res) {
  const target = await User.findById(req.params.id).select('+tokenVersion');
  if (!target) throw ApiError.notFound('User not found');
  assertCanManage(req.user, target);

  applyStatus(target, req.body.status, req.user);
  await target.save();
  const verb = { approved: 'approved', blocked: 'blocked', pending: 'moved back to pending' }[req.body.status];
  res.json({ success: true, message: `${target.name} ${verb}`, data: { user: target } });
}

/** DELETE /api/users/:id — admin. Users with orders must be blocked instead (keeps order history intact). */
export async function deleteUser(req, res) {
  const target = await User.findById(req.params.id);
  if (!target) throw ApiError.notFound('User not found');
  assertCanManage(req.user, target);

  const orders = await Order.countDocuments({ user: target._id });
  if (orders) throw ApiError.conflict(`${target.name} has ${orders} order(s) on record — block the account instead of deleting it`);

  await target.deleteOne();
  res.json({ success: true, message: `${target.name} deleted` });
}
