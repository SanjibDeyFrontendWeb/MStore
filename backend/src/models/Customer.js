import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const CUSTOMER_STATUS = ['active', 'blocked'];

/**
 * End users (shoppers). Kept in their own collection, separate from staff `users`:
 * different sign-up rules (no approval), different permissions, and a customer
 * token can never open a staff/admin route (see middleware/auth.js).
 */
const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email is invalid'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // bcrypt hash only, never returned
    },
    phone: { type: String, trim: true, maxlength: 20 },
    phoneKey: { type: String, index: { unique: true, sparse: true }, select: false },
    status: { type: String, enum: { values: CUSTOMER_STATUS, message: 'Invalid status' }, default: 'active' },
    lastLoginAt: Date,
    tokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true }
);

customerSchema.pre('validate', function syncPhoneKey() {
  if (!this.isModified('phone')) return;
  const digits = String(this.phone ?? '').replace(/\D/g, '');
  this.phoneKey = digits ? digits.slice(-10) : undefined;
});

customerSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

customerSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

customerSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.password;
    delete ret.tokenVersion;
    delete ret.phoneKey;
    delete ret.__v;
    ret.role = 'customer'; // lets the frontend tell shoppers and staff apart
    return ret;
  },
});

export const Customer = mongoose.model('Customer', customerSchema);
