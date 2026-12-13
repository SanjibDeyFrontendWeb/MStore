import mongoose from 'mongoose';
import { slugify } from '../utils/slugify.js';

export const PRODUCT_STATUS = ['active', 'draft', 'archived'];

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [120, 'Product name must be at most 120 characters'],
    },
    slug: { type: String, lowercase: true, index: true },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 32,
    },
    description: { type: String, trim: true, maxlength: 2000 },
    brand: { type: String, trim: true, maxlength: 60 },
    // Relation: every product belongs to one Category
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    compareAtPrice: { type: Number, min: [0, 'Compare-at price cannot be negative'] },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot go below zero'],
      validate: { validator: Number.isInteger, message: 'Stock must be a whole number' },
    },
    lowStockThreshold: { type: Number, default: 10, min: [0, 'Threshold cannot be negative'] },
    images: {
      type: [String],
      validate: { validator: (v) => v.length <= 6, message: 'A product can have at most 6 images' },
      default: [],
    },
    tags: { type: [String], default: [] },
    status: { type: String, enum: { values: PRODUCT_STATUS, message: 'Invalid product status' }, default: 'active' },
    isFeatured: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.index({ name: 'text', sku: 'text', brand: 'text', tags: 'text' });

productSchema.virtual('isLowStock').get(function isLowStock() {
  return this.stock <= this.lowStockThreshold;
});

productSchema.virtual('inStock').get(function inStock() {
  return this.stock > 0;
});

productSchema.pre('validate', function setSlug() {
  if (this.isModified('name') || !this.slug) this.slug = slugify(this.name);
});

productSchema.set('toJSON', {
  virtuals: true,
  transform(_doc, ret) {
    delete ret.__v;
    delete ret.id;
    return ret;
  },
});

export const Product = mongoose.model('Product', productSchema);
