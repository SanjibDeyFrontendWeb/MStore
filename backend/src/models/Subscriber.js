import mongoose from 'mongoose';

/** Newsletter sign-ups from the footer. */
const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Email is invalid'] },
    source: { type: String, enum: ['footer', 'home', 'other'], default: 'footer' },
  },
  { timestamps: true }
);

subscriberSchema.set('toJSON', { transform(_d, ret) { delete ret.__v; return ret; } });

export const Subscriber = mongoose.model('Subscriber', subscriberSchema);
