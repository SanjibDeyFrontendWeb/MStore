import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['staff', 'admin', 'superadmin'];
export const USER_STATUS = ['pending', 'approved', 'blocked'];

const userSchema = new mongoose.Schema(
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
    // Stored ONLY as a bcrypt hash; `select: false` keeps it out of every query by default.
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    phone: { type: String, trim: true, maxlength: 20 },
    // Last 10 digits of the phone, kept in sync on save; unique so two accounts can't share a number.
    phoneKey: { type: String, index: { unique: true, sparse: true }, select: false },
    role: { type: String, enum: { values: ROLES, message: 'Invalid role' }, default: 'staff' },
    status: { type: String, enum: { values: USER_STATUS, message: 'Invalid status' }, default: 'pending' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    lastLoginAt: Date,
    // Bumped on logout / block / password change to invalidate refresh tokens.
    tokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true }
);

userSchema.pre('validate', function syncPhoneKey() {
  if (!this.isModified('phone')) return;
  const digits = String(this.phone ?? '').replace(/\D/g, '');
  this.phoneKey = digits ? digits.slice(-10) : undefined;
});

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.password;
    delete ret.tokenVersion;
    delete ret.phoneKey;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
