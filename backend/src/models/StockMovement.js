import mongoose from 'mongoose';

export const MOVEMENT_TYPES = ['initial', 'restock', 'adjustment', 'sale', 'return'];

/**
 * Audit trail for every stock change: who changed it, by how much, and why.
 * Relations: Product, User (by), optional Order.
 */
const stockMovementSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    type: { type: String, enum: { values: MOVEMENT_TYPES, message: 'Invalid movement type' }, required: true },
    quantity: { type: Number, required: true }, // signed: +restock / -sale
    stockAfter: { type: Number, required: true, min: 0 },
    note: { type: String, trim: true, maxlength: 200 },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

stockMovementSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const StockMovement = mongoose.model('StockMovement', stockMovementSchema);
