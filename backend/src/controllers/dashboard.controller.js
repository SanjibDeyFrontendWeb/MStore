import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Message } from '../models/Message.js';
import { getPagination, paginated } from '../utils/query.js';

const round2 = (n) => Math.round((n || 0) * 100) / 100;

/**
 * GET /api/dashboard/stats — admin.
 * Every stat card is computed by MongoDB aggregation pipelines ($facet / $group).
 */
export async function getStats(_req, res) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const since14 = new Date(today);
  since14.setUTCDate(since14.getUTCDate() - 13);

  const [inventory] = await Product.aggregate([
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              products: { $sum: 1 },
              units: { $sum: '$stock' },
              inventoryValue: { $sum: { $multiply: ['$price', '$stock'] } },
              lowStock: { $sum: { $cond: [{ $and: [{ $lte: ['$stock', '$lowStockThreshold'] }, { $gt: ['$stock', 0] }] }, 1, 0] } },
              outOfStock: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } },
            },
          },
        ],
        byCategory: [
          { $group: { _id: '$category', products: { $sum: 1 }, units: { $sum: '$stock' }, value: { $sum: { $multiply: ['$price', '$stock'] } } } },
          { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
          { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
          { $project: { _id: 0, name: { $ifNull: ['$category.name', 'Uncategorised'] }, products: 1, units: 1, value: { $round: ['$value', 2] } } },
          { $sort: { value: -1 } },
        ],
      },
    },
  ]);

  const [orders] = await Order.aggregate([
    {
      $facet: {
        totals: [
          { $match: { status: { $ne: 'cancelled' } } },
          { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 }, units: { $sum: '$totalItems' }, avg: { $avg: '$total' } } },
        ],
        today: [
          { $match: { createdAt: { $gte: today }, status: { $ne: 'cancelled' } } },
          { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
        ],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        daily: [
          { $match: { createdAt: { $gte: since14 }, status: { $ne: 'cancelled' } } },
          { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ],
        topProducts: [
          { $match: { status: { $ne: 'cancelled' } } },
          { $unwind: '$items' },
          { $group: { _id: '$items.product', name: { $first: '$items.name' }, image: { $first: '$items.image' }, units: { $sum: '$items.quantity' }, revenue: { $sum: '$items.subtotal' } } },
          { $sort: { units: -1 } },
          { $limit: 5 },
        ],
      },
    },
  ]);

  const [users] = await User.aggregate([
    { $facet: { byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }], byRole: [{ $group: { _id: '$role', count: { $sum: 1 } } }] } },
  ]);

  // continuous 14-day series
  const dailyMap = new Map(orders.daily.map((d) => [d._id, d]));
  const daily = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since14);
    d.setUTCDate(d.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const row = dailyMap.get(key);
    return { date: key, revenue: round2(row?.revenue), orders: row?.orders ?? 0 };
  });

  const newMessages = await Message.countDocuments({ status: 'new' });
  const recentOrders = await Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email').populate('customer', 'name email');
  const lowStockItems = await Product.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } })
    .sort({ stock: 1 }).limit(6).populate('category', 'name');

  const inv = inventory.totals[0] ?? {};
  const ord = orders.totals[0] ?? {};
  const tdy = orders.today[0] ?? {};
  const toObj = (arr) => Object.fromEntries(arr.map((x) => [x._id, x.count]));

  res.json({
    success: true,
    data: {
      cards: {
        totalRevenue: round2(ord.revenue),
        todayRevenue: round2(tdy.revenue),
        todayOrders: tdy.orders ?? 0,
        totalOrders: ord.orders ?? 0,
        avgOrderValue: round2(ord.avg),
        unitsSold: ord.units ?? 0,
        products: inv.products ?? 0,
        unitsInStock: inv.units ?? 0,
        inventoryValue: round2(inv.inventoryValue),
        lowStock: inv.lowStock ?? 0,
        outOfStock: inv.outOfStock ?? 0,
        pendingApprovals: toObj(users.byStatus).pending ?? 0,
        newMessages,
      },
      ordersByStatus: toObj(orders.byStatus),
      usersByStatus: toObj(users.byStatus),
      usersByRole: toObj(users.byRole),
      daily,
      topProducts: orders.topProducts.map((p) => ({ ...p, revenue: round2(p.revenue) })),
      byCategory: inventory.byCategory,
      recentOrders,
      lowStockItems,
    },
  });
}

/** GET /api/dashboard/low-stock?page=&limit= — admin. Products at/below their threshold, emptiest first. */
export async function getLowStock(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = { $expr: { $lte: ['$stock', '$lowStockThreshold'] } };
  const [items, total] = await Promise.all([
    Product.find(filter).sort({ stock: 1, name: 1 }).skip(skip).limit(limit).populate('category', 'name slug'),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(items, total, { page, limit }) });
}
