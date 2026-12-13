import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { isAdmin } from '../middleware/auth.js';
import { escapeRegex } from '../utils/query.js';

/** GET /api/categories — public. Admins also see inactive categories. */
export async function listCategories(req, res) {
  const filter = isAdmin(req.user) ? {} : { isActive: true };
  if (req.query.search) filter.name = { $regex: escapeRegex(req.query.search), $options: 'i' };

  const categories = await Category.find(filter).sort({ name: 1 }).populate('productCount');
  res.json({ success: true, data: { items: categories } });
}

/** GET /api/categories/:idOrSlug — public. */
export async function getCategory(req, res) {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
  const category = await Category.findOne(query).populate('productCount');
  if (!category || (!category.isActive && !isAdmin(req.user))) throw ApiError.notFound('Category not found');
  res.json({ success: true, data: { category } });
}

/** POST /api/categories — admin. */
export async function createCategory(req, res) {
  const category = await Category.create(req.body);
  res.status(201).json({ success: true, message: 'Category created', data: { category } });
}

/** PATCH /api/categories/:id — admin. */
export async function updateCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');
  category.set(req.body);
  await category.save();
  res.json({ success: true, message: 'Category updated', data: { category } });
}

/** DELETE /api/categories/:id — admin. Refuses while products still use it. */
export async function deleteCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');

  const inUse = await Product.countDocuments({ category: category._id });
  if (inUse) {
    throw ApiError.conflict(`Cannot delete — ${inUse} product(s) still belong to "${category.name}". Move or delete them first.`);
  }
  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted' });
}
