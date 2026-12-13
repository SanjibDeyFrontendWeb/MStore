import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Access token: short-lived, sent on every request in the Authorization header.
 * Payload is intentionally small — id, role, name — never the password or email secrets.
 */
export function signAccessToken(user, kind = 'staff') {
  return jwt.sign(
    { sub: user._id.toString(), kind, role: kind === 'customer' ? 'customer' : user.role, name: user.name },
    env.accessSecret,
    { expiresIn: env.accessExpires }
  );
}

/**
 * Refresh token: long-lived, only used on POST /auth/refresh.
 * `kind` is "staff" (users collection) or "customer" (customers collection).
 * `tv` (token version) lets us revoke every refresh token of a user by bumping user.tokenVersion
 * (done on logout, password change, block).
 */
export function signRefreshToken(user, kind = 'staff') {
  return jwt.sign(
    { sub: user._id.toString(), tv: user.tokenVersion, kind },
    env.refreshSecret,
    { expiresIn: env.refreshExpires }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.accessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.refreshSecret);
}

export function issueTokens(user, kind = 'staff') {
  return { accessToken: signAccessToken(user, kind), refreshToken: signRefreshToken(user, kind) };
}
