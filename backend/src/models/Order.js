import mongoose from 'mongoose';

// completed = delivered for online orders
export const ORDER_STATUS = ['pending', 'processing', 'shipped', 'completed', 'cancelled'];
export const ORDER_CHANNELS = ['staff', 'online'];
export const PAYMENT_METHODS = ['cod', 'card'];
export const PAYMENT_STATUS = ['pending', 'paid', 'refunded', 'failed'];

/**
 * Each line keeps a reference to the Product (for populate) AND a snapshot of
 * name / price at the moment of ordering, so later price edits never change old orders.
 */
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    sku: { type: String, required: true },
    image: String,
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: [1, 'Quantity must be at least 1'] },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    line1: { type: String, required: true, trim: true, maxlength: 120 },
    line2: { type: String, trim: true, maxlength: 120 },
    landmark: { type: String, trim: true, maxlength: 80 },
    city: { type: String, required: true, trim: true, maxlength: 60 },
    state: { type: String, required: true, trim: true, maxlength: 60 },
    pincode: { type: String, required: true, match: [/^[1-9]\d{5}$/, 'Invalid PIN code'] },
    country: { type: String, default: 'India' },
  },
  { _id: false }
);

/** Demo payment record. For cards ONLY brand + last 4 digits are kept — never the full number, expiry or CVV. */
const paymentSchema = new mongoose.Schema(
  {
    method: { type: String, enum: PAYMENT_METHODS, required: true },
    status: { type: String, enum: PAYMENT_STATUS, default: 'pending' },
    cardBrand: String,
    cardLast4: { type: String, match: /^\d{4}$/ },
    transactionId: String,
    paidAt: Date,
  },
  { _id: false }
);

const statusEventSchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUS, required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // staff/admin who changed it (empty = the customer)
    note: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    channel: { type: String, enum: ORDER_CHANNELS, default: 'staff', index: true },
    // Relation: who placed it — a staff user (channel staff) OR a customer (channel online), never both
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', index: true },
    items: {
      type: [orderItemSchema],
      validate: { validator: (v) => v.length > 0, message: 'An order needs at least one item' },
    },
    totalItems: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    customerName: { type: String, trim: true, maxlength: 80 },
    note: { type: String, trim: true, maxlength: 500 },
    shippingAddress: addressSchema,
    billingAddress: addressSchema,
    payment: paymentSchema,
    status: {
      type: String,
      enum: { values: ORDER_STATUS, message: 'Invalid order status' },
      default: 'pending',
      index: true,
    },
    statusHistory: { type: [statusEventSchema], default: [] },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });

orderSchema.pre('validate', function exactlyOneOwner() {
  if (!this.user === !this.customer) this.invalidate('user', 'An order belongs to either a staff user or a customer');
  if (this.channel === 'online' && (!this.shippingAddress || !this.payment)) {
    this.invalidate('shippingAddress', 'Online orders need a shipping address and a payment method');
  }
});

orderSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const Order = mongoose.model('Order', orderSchema);
