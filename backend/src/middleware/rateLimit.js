import { rateLimit } from 'express-rate-limit';

const json = (message) => ({ success: false, message });

/** Brute-force protection for login / register / refresh. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: json('Too many authentication attempts. Please try again in 15 minutes.'),
});

/** Generous global limit for the rest of the API. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: json('Too many requests. Please slow down.'),
});
