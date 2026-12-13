import { User } from '../models/User.js';
import { ApiError } from './ApiError.js';

/** Comparable form of a phone number: its last 10 digits ("+91 98765-43210" -> "9876543210"). */
export function phoneKey(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  return digits ? digits.slice(-10) : undefined;
}

/**
 * Throws 409 if the email and/or phone already belong to another account.
 * `model` is the collection to check (staff Users by default, or Customers).
 * Both are checked in one go so the form can flag every conflicting field at once.
 */
export async function assertEmailPhoneAvailable({ email, phone, excludeId, model = User } = {}) {
  const notMe = excludeId ? { _id: { $ne: excludeId } } : {};
  const key = phoneKey(phone);
  const [emailTaken, phoneTaken] = await Promise.all([
    email ? model.exists({ email: String(email).toLowerCase(), ...notMe }) : null,
    key ? model.exists({ phoneKey: key, ...notMe }) : null,
  ]);

  const details = [];
  if (emailTaken) details.push({ field: 'email', message: 'An account with this email already exists' });
  if (phoneTaken) details.push({ field: 'phone', message: 'An account with this phone number already exists' });
  if (details.length) {
    const message = details.length === 2 ? 'An account with this email and phone number already exists' : details[0].message;
    throw ApiError.conflict(message, details);
  }
}
