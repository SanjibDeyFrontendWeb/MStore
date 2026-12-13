import mongoose from 'mongoose';

export const MESSAGE_STATUS = ['new', 'read', 'archived'];

/** Contact-form submissions from the public Contact page. */
const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: { type: String, required: [true, 'Email is required'], lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Email is invalid'] },
    subject: { type: String, required: [true, 'Subject is required'], trim: true, maxlength: 120 },
    message: { type: String, required: [true, 'Message is required'], trim: true, minlength: 10, maxlength: 2000 },
    status: { type: String, enum: { values: MESSAGE_STATUS, message: 'Invalid status' }, default: 'new', index: true },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

messageSchema.set('toJSON', { transform(_d, ret) { delete ret.__v; return ret; } });

export const Message = mongoose.model('Message', messageSchema);
