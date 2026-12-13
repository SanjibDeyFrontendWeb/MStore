import { z } from 'zod';
import { ORDER_STATUS } from '../models/Order.js';
import { PRODUCT_STATUS } from '../models/Product.js';
import { ROLES, USER_STATUS } from '../models/User.js';
import { MESSAGE_STATUS } from '../models/Message.js';
import { CUSTOMER_STATUS } from '../models/Customer.js';
import { PIN_REGEX, STATES, statesForPin } from '../utils/india.js';

// ---------- helpers ----------
const text = (label) =>
  z.string({ error: (iss) => (iss.input === undefined ? `${label} is required` : `${label} must be text`) }).trim();

const num = (label) =>
  z.coerce.number({ error: (iss) => (iss.input === undefined ? `${label} is required` : `${label} must be a number`) });

export const objectId = (label = 'id') =>
  text(label).regex(/^[a-f\d]{24}$/i, `${label} is not a valid id`);

const email = text('Email').toLowerCase().regex(/^\S+@\S+\.\S+$/, 'Enter a valid email address');

const password = text('Password')
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const url = text('Image URL').regex(/^https?:\/\/\S+$/i, 'Image must be a valid http(s) URL');

export const idParam = z.object({ id: objectId('id') });

// Optional Indian mobile: empty clears it; otherwise +91 (optional) and 10 digits starting 6–9.
// Spaces / dashes are ignored and the value is stored as "+91 9876543210".
const INDIAN_MOBILE = /^(?:\+?91|0)?([6-9]\d{9})$/;
const phone = text('Phone')
  .max(20, 'Phone must be at most 20 characters')
  .refine((v) => v === '' || INDIAN_MOBILE.test(v.replace(/[\s-]/g, '')), 'Enter a valid 10-digit mobile number after +91')
  .transform((v) => (v === '' ? v : `+91 ${v.replace(/[\s-]/g, '').match(INDIAN_MOBILE)[1]}`))
  .optional();

// Required Indian mobile (checkout addresses, customer sign-up)
const mobile = (label = 'Phone') =>
  text(label)
    .min(1, `${label} is required`)
    .refine((v) => INDIAN_MOBILE.test(v.replace(/[\s-]/g, '')), 'Enter a valid 10-digit mobile number after +91')
    .transform((v) => `+91 ${v.replace(/[\s-]/g, '').match(INDIAN_MOBILE)[1]}`);

// ---------- auth ----------
export const registerSchema = z
  .object({
    name: text('Name').min(2, 'Name must be at least 2 characters').max(60, 'Name must be at most 60 characters'),
    email,
    password,
    confirmPassword: text('Confirm password').min(1, 'Please confirm your password'),
    phone,
  })
  .refine((o) => o.password === o.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const loginSchema = z.object({
  email,
  password: text('Password').min(1, 'Password is required'),
});

export const refreshSchema = z.object({
  refreshToken: text('Refresh token').min(10, 'Refresh token is required'),
});

export const updateMeSchema = z
  .object({
    name: text('Name').min(2, 'Name must be at least 2 characters').max(60).optional(),
    phone,
  })
  .refine((o) => Object.keys(o).length > 0, 'Provide at least one field to update');

export const changePasswordSchema = z.object({
  currentPassword: text('Current password').min(1, 'Current password is required'),
  newPassword: password,
});

// ---------- categories ----------
export const categoryCreateSchema = z.object({
  name: text('Category name').min(2, 'Category name must be at least 2 characters').max(40),
  description: text('Description').max(300).optional(),
  image: url.optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});
export const categoryUpdateSchema = categoryCreateSchema
  .partial()
  .refine((o) => Object.keys(o).length > 0, 'Provide at least one field to update');

// ---------- products ----------
const productBase = {
  name: text('Product name').min(2, 'Product name must be at least 2 characters').max(120),
  sku: text('SKU').min(2, 'SKU must be at least 2 characters').max(32).regex(/^[A-Za-z0-9-_]+$/, 'SKU may only contain letters, numbers, - and _'),
  description: text('Description').max(2000).optional(),
  brand: text('Brand').max(60).optional(),
  category: objectId('Category'),
  price: num('Price').min(0, 'Price cannot be negative').max(10_000_000, 'Price is too large'),
  compareAtPrice: num('Compare-at price').min(0).optional().nullable(),
  stock: num('Stock').int('Stock must be a whole number').min(0, 'Stock cannot be negative'),
  lowStockThreshold: num('Low-stock threshold').int().min(0, 'Threshold cannot be negative').optional(),
  images: z.array(url).max(6, 'A product can have at most 6 images').optional(),
  tags: z.array(text('Tag').max(30)).max(15).optional(),
  status: z.enum(PRODUCT_STATUS, { error: `Status must be one of: ${PRODUCT_STATUS.join(', ')}` }).optional(),
  isFeatured: z.boolean().optional(),
};

export const productCreateSchema = z.object(productBase);
export const productUpdateSchema = z
  .object(productBase)
  .partial()
  .refine((o) => Object.keys(o).length > 0, 'Provide at least one field to update');

export const productListQuery = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().optional(),
  sort: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  lowStock: z.enum(['true', 'false']).optional(),
  onSale: z.enum(['true', 'false']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  status: z.enum([...PRODUCT_STATUS, 'all']).optional(),
});

export const stockAdjustSchema = z
  .object({
    type: z.enum(['restock', 'adjustment'], { error: 'Type must be "restock" or "adjustment"' }),
    quantity: num('Quantity').int('Quantity must be a whole number'),
    note: text('Note').max(200).optional(),
  })
  .refine((o) => o.quantity !== 0, { message: 'Quantity cannot be zero', path: ['quantity'] })
  .refine((o) => o.type !== 'restock' || o.quantity > 0, { message: 'Restock quantity must be positive', path: ['quantity'] });

// ---------- orders ----------
export const orderCreateSchema = z.object({
  items: z
    .array(
      z.object({
        product: objectId('Product'),
        quantity: num('Quantity').int('Quantity must be a whole number').min(1, 'Quantity must be at least 1').max(999, 'Quantity is too large'),
      }),
      { error: 'Items are required' }
    )
    .min(1, 'Add at least one product to the order')
    .max(50, 'An order can contain at most 50 different products'),
  customerName: text('Customer name').max(80).optional(),
  note: text('Note').max(500).optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUS, { error: `Status must be one of: ${ORDER_STATUS.join(', ')}` }),
  note: text('Note').max(200).optional(),
});

// ---------- users (admin) ----------
export const userCreateSchema = z.object({
  name: text('Name').min(2).max(60),
  email,
  password,
  phone,
  role: z.enum(ROLES, { error: `Role must be one of: ${ROLES.join(', ')}` }).optional(),
  status: z.enum(USER_STATUS, { error: `Status must be one of: ${USER_STATUS.join(', ')}` }).optional(),
});

export const userUpdateSchema = z
  .object({
    name: text('Name').min(2).max(60).optional(),
    phone,
    role: z.enum(ROLES, { error: `Role must be one of: ${ROLES.join(', ')}` }).optional(),
    status: z.enum(USER_STATUS, { error: `Status must be one of: ${USER_STATUS.join(', ')}` }).optional(),
  })
  .refine((o) => Object.keys(o).length > 0, 'Provide at least one field to update');

export const userStatusSchema = z.object({
  status: z.enum(USER_STATUS, { error: `Status must be one of: ${USER_STATUS.join(', ')}` }),
});

// ---------- contact & newsletter ----------
export const contactSchema = z.object({
  name: text('Name').min(2, 'Name must be at least 2 characters').max(80),
  email,
  subject: text('Subject').min(3, 'Subject must be at least 3 characters').max(120),
  message: text('Message').min(10, 'Message must be at least 10 characters').max(2000, 'Message is too long'),
});

export const messageStatusSchema = z.object({
  status: z.enum(MESSAGE_STATUS, { error: `Status must be one of: ${MESSAGE_STATUS.join(', ')}` }),
});

export const subscribeSchema = z.object({
  email,
  source: z.enum(['footer', 'home', 'other']).optional(),
});

// ---------- customers (shoppers) ----------
export const customerRegisterSchema = z
  .object({
    name: text('Name').min(2, 'Name must be at least 2 characters').max(60, 'Name must be at most 60 characters'),
    email,
    phone: mobile('Mobile number'),
    password,
    confirmPassword: text('Confirm password').min(1, 'Please confirm your password'),
  })
  .refine((o) => o.password === o.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const customerUpdateSchema = z
  .object({
    name: text('Name').min(2, 'Name must be at least 2 characters').max(60).optional(),
    phone: mobile('Mobile number').optional(),
  })
  .refine((o) => Object.keys(o).length > 0, 'Provide at least one field to update');

export const customerStatusSchema = z.object({
  status: z.enum(CUSTOMER_STATUS, { error: `Status must be one of: ${CUSTOMER_STATUS.join(', ')}` }),
});

export const pincodeParam = z.object({ pin: text('PIN code').regex(PIN_REGEX, 'Enter a valid 6-digit PIN code') });

const address = z
  .object({
    fullName: text('Full name').min(2, 'Full name must be at least 2 characters').max(80),
    phone: mobile('Mobile number'),
    line1: text('Address').min(5, 'Enter the house / flat number and street').max(120),
    line2: text('Address line 2').max(120).optional(),
    landmark: text('Landmark').max(80).optional(),
    city: text('City').min(2, 'City is required').max(60),
    state: z.enum(STATES, { error: 'Select a state' }),
    pincode: text('PIN code').regex(PIN_REGEX, 'Enter a valid 6-digit PIN code'),
  })
  // the PIN decides the state — catches typos like a Bengaluru PIN with Delhi
  .superRefine((a, ctx) => {
    const states = statesForPin(a.pincode);
    if (!states.length) ctx.addIssue({ code: 'custom', path: ['pincode'], message: 'This PIN code is not serviceable' });
    else if (!states.includes(a.state)) ctx.addIssue({ code: 'custom', path: ['state'], message: `PIN ${a.pincode} is in ${states.join(' / ')}` });
  });

/** Luhn checksum — the check every real card number passes. */
const luhn = (digits) => {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
};

// Demo card: validated here, then only brand + last 4 are stored. The CVV is never sent to the server.
const card = z.object({
  number: text('Card number')
    .transform((v) => v.replace(/[\s-]/g, ''))
    .refine((v) => /^\d{13,19}$/.test(v) && luhn(v), 'Enter a valid card number'),
  name: text('Name on card').min(2, 'Enter the name on the card').max(60),
  expiry: text('Expiry')
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Use MM/YY')
    .refine((v) => {
      const [m, y] = v.split('/').map(Number);
      return new Date(2000 + y, m, 1) > new Date(); // valid through the end of that month
    }, 'This card has expired'),
});

export const checkoutSchema = z
  .object({
    items: orderCreateSchema.shape.items,
    shippingAddress: address,
    billingSameAsShipping: z.boolean().default(true),
    billingAddress: address.optional(),
    payment: z.discriminatedUnion('method', [
      z.object({ method: z.literal('cod') }),
      z.object({ method: z.literal('card'), card }),
    ], { error: 'Choose Cash on Delivery or Card' }),
    note: text('Delivery note').max(300).optional(),
  })
  .refine((o) => o.billingSameAsShipping || o.billingAddress, { path: ['billingAddress'], message: 'Enter a billing address' });
