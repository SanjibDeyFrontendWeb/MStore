import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { StockMovement } from '../models/StockMovement.js';
import { ApiError } from '../utils/ApiError.js';
import { isAdmin } from '../middleware/auth.js';
import { escapeRegex, getPagination, getSort, paginated } from '../utils/query.js';

const SORTABLE = ['price', 'name', 'createdAt', 'stock', 'updatedAt'];
const CATEGORY_FIELDS = 'name slug isActive';

/**
 * GET /api/products?page=&limit=&search=&category=&sort=&minPrice=&maxPrice=&inStock=&lowStock=&onSale=&featured=&status=
 * Public catalogue. Non-admins only see "active" products in active categories.
 */
export async function listProducts(req, res) {
  const q = req.validated?.query ?? req.query;
  const { page, limit, skip } = getPagination(q, { defaultLimit: 12 });
  const admin = isAdmin(req.user);
  const filter = {};

  if (!admin || !q.status) filter.status = 'active';
  else if (q.status !== 'all') filter.status = q.status;

  if (q.search) {
    const rx = { $regex: escapeRegex(q.search), $options: 'i' };
    filter.$or = [{ name: rx }, { sku: rx }, { brand: rx }, { tags: rx }];
  }

  if (q.category) {
    const cat = mongoose.isValidObjectId(q.category)
      ? await Category.findById(q.category)
      : await Category.findOne({ slug: q.category.toLowerCase() });
    if (!cat || (!admin && !cat.isActive)) return res.json({ success: true, data: paginated([], 0, { page, limit }) });
    filter.category = cat._id;
  }

  if (!admin) {
    const inactive = await Category.find({ isActive: false }).distinct('_id');
    if (inactive.length) filter.category = filter.category ?? { $nin: inactive };
  }

  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    filter.price = {};
    if (q.minPrice !== undefined) filter.price.$gte = Number(q.minPrice);
    if (q.maxPrice !== undefined) filter.price.$lte = Number(q.maxPrice);
  }
  if (q.inStock === 'true') filter.stock = { $gt: 0 };
  if (q.inStock === 'false') filter.stock = 0;
  const exprs = [];
  if (q.lowStock === 'true') exprs.push({ $lte: ['$stock', '$lowStockThreshold'] });
  if (q.onSale === 'true') exprs.push({ $gt: [{ $ifNull: ['$compareAtPrice', 0] }, '$price'] });
  if (exprs.length) filter.$expr = exprs.length === 1 ? exprs[0] : { $and: exprs };
  if (q.featured === 'true') filter.isFeatured = true;

  const sort = getSort(q.sort, SORTABLE);
  const [items, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit).populate('category', CATEGORY_FIELDS),
    Product.countDocuments(filter),
  ]);

  res.json({ success: true, data: paginated(items, total, { page, limit }) });
}

/** GET /api/products/:idOrSlug — public. */
export async function getProduct(req, res) {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
  const product = await Product.findOne(query)
    .populate('category', CATEGORY_FIELDS)
    .populate('createdBy', 'name');

  if (!product || (product.status !== 'active' && !isAdmin(req.user))) throw ApiError.notFound('Product not found');

  // Related: up to 10 products — same category first, then topped up from other visible
  // categories (featured and in-stock first) so the page always shows at least 6 when possible.
  const RELATED_MAX = 10;
  const sameCategory = await Product.find({ category: product.category?._id, _id: { $ne: product._id }, status: 'active' })
    .sort({ isFeatured: -1, stock: -1, createdAt: -1 })
    .limit(RELATED_MAX)
    .populate('category', CATEGORY_FIELDS);
  let related = sameCategory;
  if (related.length < RELATED_MAX) {
    const visibleCats = await Category.find({ isActive: true }).distinct('_id');
    const others = await Product.find({
      _id: { $nin: [product._id, ...related.map((p) => p._id)] },
      category: { $in: visibleCats },
      status: 'active',
    })
      .sort({ isFeatured: -1, stock: -1, createdAt: -1 })
      .limit(RELATED_MAX - related.length)
      .populate('category', CATEGORY_FIELDS);
    related = [...related, ...others];
  }

  res.json({ success: true, data: { product, related } });
}

async function assertCategory(id) {
  if (!(await Category.exists({ _id: id }))) {
    throw ApiError.badRequest('Category not found', [{ field: 'category', message: 'Selected category does not exist' }]);
  }
}

/** POST /api/products — admin. */
export async function createProduct(req, res) {
  await assertCategory(req.body.category);
  const product = await Product.create({ ...req.body, createdBy: req.user._id });

  if (product.stock > 0) {
    await StockMovement.create({
      product: product._id, type: 'initial', quantity: product.stock, stockAfter: product.stock,
      note: 'Opening stock', by: req.user._id,
    });
  }
  await product.populate('category', CATEGORY_FIELDS);
  res.status(201).json({ success: true, message: 'Product created', data: { product } });
}

/** PATCH /api/products/:id — admin. A stock change here is logged as an "adjustment". */
export async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');
  if (req.body.category) await assertCategory(req.body.category);

  const before = product.stock;
  product.set(req.body);
  await product.save();

  if (req.body.stock !== undefined && req.body.stock !== before) {
    await StockMovement.create({
      product: product._id, type: 'adjustment', quantity: product.stock - before, stockAfter: product.stock,
      note: 'Edited from product form', by: req.user._id,
    });
  }
  await product.populate('category', CATEGORY_FIELDS);
  res.json({ success: true, message: 'Product updated', data: { product } });
}

/** DELETE /api/products/:id — admin. Past orders keep their own snapshot of name/price. */
export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');
  await StockMovement.deleteMany({ product: product._id });
  res.json({ success: true, message: `"${product.name}" deleted` });
}

/**
 * POST /api/products/:id/stock — admin.  { type: 'restock' | 'adjustment', quantity: ±n, note }
 * Atomic: the $gte guard inside the update filter means stock can never drop below zero,
 * even if two admins adjust at the same time.
 */
export async function adjustStock(req, res) {
  const { type, quantity, note } = req.body;
  const filter = { _id: req.params.id };
  if (quantity < 0) filter.stock = { $gte: -quantity };

  const product = await Product.findOneAndUpdate(filter, { $inc: { stock: quantity } }, { returnDocument: 'after', runValidators: true })
    .populate('category', CATEGORY_FIELDS);

  if (!product) {
    const exists = await Product.findById(req.params.id).select('stock');
    if (!exists) throw ApiError.notFound('Product not found');
    throw ApiError.badRequest(`Insufficient stock — only ${exists.stock} unit(s) available, cannot remove ${-quantity}`);
  }

  const movement = await StockMovement.create({
    product: product._id, type, quantity, stockAfter: product.stock, note, by: req.user._id,
  });
  res.json({ success: true, message: `Stock updated to ${product.stock}`, data: { product, movement } });
}

/** GET /api/products/:id/stock-movements — admin. Audit trail. */
export async function listStockMovements(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = { product: req.params.id };
  const [items, total] = await Promise.all([
    StockMovement.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('by', 'name role')
      .populate('order', 'orderNumber'),
    StockMovement.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(items, total, { page, limit }) });
}

/** GET /api/stock-movements — admin. Recent stock activity across all products. */
export async function listAllStockMovements(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = {};
  if (req.query.type) filter.type = req.query.type;
  const [items, total] = await Promise.all([
    StockMovement.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('product', 'name sku images stock')
      .populate('by', 'name role')
      .populate('order', 'orderNumber'),
    StockMovement.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(items, total, { page, limit }) });
}
