/**
 * Indian states / union territories and a PIN-code → state lookup.
 *
 * India Post assigns PIN codes by region, so the first 2–3 digits identify the state.
 * A few prefixes are shared (e.g. 160 = Chandigarh or Mohali, Punjab), so the lookup returns
 * every state a PIN can belong to; the first one is the most likely.
 * Copy of backend/src/utils/india.js (the server re-checks every address) — keep them in sync.
 */
export const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh',
  'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal',
];

// [first 3-digit prefix, last 3-digit prefix, states]. Later rows override earlier ones.
const RANGES = [
  [110, 119, ['Delhi']],
  [120, 136, ['Haryana']],
  [140, 159, ['Punjab']],
  [160, 160, ['Chandigarh', 'Punjab']],
  [161, 169, ['Punjab']],
  [170, 179, ['Himachal Pradesh']],
  [180, 193, ['Jammu and Kashmir']],
  [194, 194, ['Ladakh', 'Jammu and Kashmir']],
  [200, 285, ['Uttar Pradesh']],
  [244, 244, ['Uttar Pradesh', 'Uttarakhand']],
  [246, 246, ['Uttarakhand']],
  [247, 247, ['Uttar Pradesh', 'Uttarakhand']],
  [248, 249, ['Uttarakhand']],
  [262, 262, ['Uttar Pradesh', 'Uttarakhand']],
  [263, 263, ['Uttarakhand']],
  [301, 345, ['Rajasthan']],
  [360, 396, ['Gujarat']],
  [362, 362, ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu']],
  [396, 396, ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu']],
  [400, 445, ['Maharashtra']],
  [403, 403, ['Goa']],
  [450, 488, ['Madhya Pradesh']],
  [490, 497, ['Chhattisgarh']],
  [500, 509, ['Telangana']],
  [515, 535, ['Andhra Pradesh']],
  [533, 533, ['Andhra Pradesh', 'Puducherry']],
  [560, 591, ['Karnataka']],
  [600, 643, ['Tamil Nadu']],
  [605, 605, ['Puducherry', 'Tamil Nadu']],
  [607, 607, ['Tamil Nadu', 'Puducherry']],
  [609, 609, ['Tamil Nadu', 'Puducherry']],
  [670, 695, ['Kerala']],
  [673, 673, ['Kerala', 'Puducherry']],
  [682, 682, ['Kerala', 'Lakshadweep']],
  [700, 743, ['West Bengal']],
  [737, 737, ['Sikkim']],
  [744, 744, ['Andaman and Nicobar Islands']],
  [751, 770, ['Odisha']],
  [781, 788, ['Assam']],
  [790, 792, ['Arunachal Pradesh']],
  [793, 794, ['Meghalaya']],
  [795, 795, ['Manipur']],
  [796, 796, ['Mizoram']],
  [797, 798, ['Nagaland']],
  [799, 799, ['Tripura']],
  [800, 855, ['Bihar']],
  [813, 816, ['Jharkhand', 'Bihar']],
  [822, 822, ['Jharkhand']],
  [825, 835, ['Jharkhand']],
];

export const PIN_REGEX = /^[1-9]\d{5}$/;

/** "560001" → ["Karnataka"]; unknown / invalid → []. */
export function statesForPin(pin) {
  const p = String(pin ?? '').trim();
  if (!PIN_REGEX.test(p)) return [];
  const prefix = Number(p.slice(0, 3));
  let match = [];
  for (const [from, to, states] of RANGES) if (prefix >= from && prefix <= to) match = states;
  return match;
}

// ---- checkout rules (mirror backend/src/controllers/customer.controller.js) ----
export const FREE_SHIPPING_MIN = 2999;
export const SHIPPING_FEE = 99;
export const shippingFor = (subtotal) => (subtotal >= FREE_SHIPPING_MIN || subtotal === 0 ? 0 : SHIPPING_FEE);

// ---- how order / payment states read to shoppers ----
export const CUSTOMER_STATUS = {
  pending: 'Order placed',
  processing: 'Being packed',
  shipped: 'Shipped',
  completed: 'Delivered',
  cancelled: 'Cancelled',
};
export const TRACK_STEPS = ['pending', 'processing', 'shipped', 'completed'];
export const PAYMENT_LABEL = { cod: 'Cash on Delivery', card: 'Card' };
export const PAYMENT_STATUS_LABEL = { pending: 'Pay on delivery', paid: 'Paid', refunded: 'Refunded', failed: 'Not collected' };
