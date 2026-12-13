import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Customer } from '../models/Customer.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokens.js';

function readBearer(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

/**
 * protect — request lifecycle:
 *  1. read "Authorization: Bearer <jwt>"          → missing  = 401
 *  2. verify signature + expiry with the secret    → invalid  = 401 (expired → code TOKEN_EXPIRED)
 *  3. load the user fresh from the DB              → deleted  = 401
 *  4. check account status (pending/blocked)       → not approved = 403
 *  5. attach req.user and continue to the controller
 */
function readPayload(req) {
  const token = readBearer(req);
  if (!token) throw ApiError.unauthorized('Authentication required — please log in');
  try {
    return verifyAccessToken(token);
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      const e = ApiError.unauthorized('Session expired — please refresh your token');
      e.code = 'TOKEN_EXPIRED';
      throw e;
    }
    throw ApiError.unauthorized('Invalid token');
  }
}

export async function protect(req, _res, next) {
  const payload = readPayload(req);
  // A shopper's token is valid, but this route belongs to the team → 403, not 401.
  if (payload.kind === 'customer') throw ApiError.forbidden('Customer accounts cannot access staff or admin routes');

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('User for this token no longer exists');
  if (user.status === 'blocked') throw ApiError.forbidden('Your account has been blocked. Contact an administrator.');
  if (user.status === 'pending') throw ApiError.forbidden('Your account is awaiting admin approval.');

  req.user = user;
  next();
}

/** Like protect, but never fails — used on public routes that show more to admins. */
export async function optionalAuth(req, _res, next) {
  const token = readBearer(req);
  if (!token) return next();
  try {
    const payload = verifyAccessToken(token);
    if (payload.kind === 'customer') return next(); // shoppers see the public catalogue
    const user = await User.findById(payload.sub);
    if (user && user.status === 'approved') req.user = user;
  } catch {
    /* ignore — treated as anonymous */
  }
  next();
}

/**
 * protectCustomer — same lifecycle as protect, for shopper routes (/api/customer/*).
 * A staff/admin token here → 403: the team uses the admin panel, not the shopper account.
 */
export async function protectCustomer(req, _res, next) {
  const payload = readPayload(req);
  if (payload.kind !== 'customer') throw ApiError.forbidden('This area is for customer accounts — staff use the team login');
  const customer = await Customer.findById(payload.sub);
  if (!customer) throw ApiError.unauthorized('Account for this token no longer exists');
  if (customer.status === 'blocked') throw ApiError.forbidden('Your account has been blocked. Please contact support.');
  req.customer = customer;
  next();
}

/**
 * authorize('admin','superadmin') — runs AFTER protect.
 * The user IS authenticated (so not 401) but lacks the role → 403 Forbidden.
 */
export function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden(`Access denied — requires role: ${roles.join(' or ')}`);
    }
    next();
  };
}

export const isAdmin = (user) => user && ['admin', 'superadmin'].includes(user.role);
