import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { issueTokens, verifyRefreshToken } from '../utils/tokens.js';
import { assertEmailPhoneAvailable } from '../utils/uniqueness.js';

function statusGuard(user) {
  if (user.status === 'pending') {
    throw ApiError.forbidden('Your account is awaiting admin approval. You will be able to log in once approved.');
  }
  if (user.status === 'blocked') {
    throw ApiError.forbidden('Your account has been blocked. Contact an administrator.');
  }
}

/** POST /api/auth/register — public. New staff accounts start as "pending". */
export async function register(req, res) {
  const { name, email, password, phone } = req.body;
  await assertEmailPhoneAvailable({ email, phone });

  const user = await User.create({ name, email, password, phone, role: 'staff', status: 'pending' });
  res.status(201).json({
    success: true,
    message: 'Account created! An administrator needs to approve it before you can sign in.',
    data: { user },
  });
}

/** POST /api/auth/login — public. Returns access + refresh JWTs. */
export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +tokenVersion');

  // Same message for "no user" and "wrong password" — don't reveal which emails exist.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  statusGuard(user);

  user.lastLoginAt = new Date();
  await user.save({ validateModifiedOnly: true });

  res.json({ success: true, message: `Welcome back, ${user.name.split(' ')[0]}!`, data: { user, ...issueTokens(user) } });
}

/** POST /api/auth/refresh — public. Rotates the token pair. */
export async function refresh(req, res) {
  let payload;
  try {
    payload = verifyRefreshToken(req.body.refreshToken);
  } catch {
    throw ApiError.unauthorized('Refresh token is invalid or expired — please log in again');
  }
  if (payload.kind === 'customer') throw ApiError.unauthorized('Customer sessions refresh at /api/customer/refresh');

  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user || user.tokenVersion !== payload.tv) {
    throw ApiError.unauthorized('Refresh token has been revoked — please log in again');
  }
  statusGuard(user);

  res.json({ success: true, data: { user, ...issueTokens(user) } });
}

/** POST /api/auth/logout — protected. Revokes all refresh tokens of this user. */
export async function logout(req, res) {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  res.json({ success: true, message: 'Logged out successfully' });
}

/** GET /api/auth/me — protected. */
export async function me(req, res) {
  res.json({ success: true, data: { user: req.user } });
}

/** PATCH /api/auth/me — protected. */
export async function updateMe(req, res) {
  const { name, phone } = req.body;
  if (phone) await assertEmailPhoneAvailable({ phone, excludeId: req.user._id });
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();
  res.json({ success: true, message: 'Profile updated', data: { user: req.user } });
}

/** PATCH /api/auth/change-password — protected. Revokes old sessions, returns fresh tokens. */
export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect', [{ field: 'currentPassword', message: 'Current password is incorrect' }]);
  }
  user.password = req.body.newPassword;
  user.tokenVersion += 1;
  await user.save();
  res.json({ success: true, message: 'Password changed', data: { user, ...issueTokens(user) } });
}
