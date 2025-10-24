import { Router } from 'express';
import { authRequired, requireRole } from '../middleware/auth.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';

const router = Router();

router.use(authRequired, requireRole('admin'));

router.get('/summary', async (req, res) => {
  const { start, end } = req.query;
  const match = {};
  if (start || end) {
    match.createdAt = {};
    if (start) match.createdAt.$gte = new Date(start);
    if (end) {
      const e = new Date(end); e.setHours(23,59,59,999); match.createdAt.$lte = e;
    }
  }
  const pipeline = [];
  if (Object.keys(match).length) pipeline.push({ $match: match });
  pipeline.push({ $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } });
  const [salesAgg] = await Order.aggregate(pipeline);
  const activeOrders = await Order.countDocuments({ status: { $in: ['Pending', 'Shipped'] } });
  const totalProducts = await Product.countDocuments();
  const lowStock = await Product.countDocuments({ stock: { $lt: 10 } });
  res.json({
    totalSales: salesAgg?.total || 0,
    totalOrders: salesAgg?.count || 0,
    activeOrders,
    stock: { totalProducts, lowStock }
  });
});

router.get('/monthly-revenue', async (req, res) => {
  const { start, end } = req.query;
  let match = {};
  if (start || end) {
    match.createdAt = {};
    if (start) match.createdAt.$gte = new Date(start);
    if (end) { const e = new Date(end); e.setHours(23,59,59,999); match.createdAt.$lte = e; }
  } else {
    const since = new Date(); since.setMonth(since.getMonth() - 11); since.setDate(1); since.setHours(0,0,0,0);
    match = { createdAt: { $gte: since } };
  }
  const data = await Order.aggregate([
    { $match: match },
    { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, revenue: { $sum: '$total' } } },
    { $sort: { '_id.y': 1, '_id.m': 1 } }
  ]);
  res.json({ data });
});

router.get('/top-products', async (req, res) => {
  const limit = Number(req.query.limit || 5);
  const { start, end } = req.query;
  const match = {};
  if (start || end) {
    match.createdAt = {};
    if (start) match.createdAt.$gte = new Date(start);
    if (end) { const e = new Date(end); e.setHours(23,59,59,999); match.createdAt.$lte = e; }
  }
  const pipeline = [];
  if (Object.keys(match).length) pipeline.push({ $match: match });
  pipeline.push(
    { $unwind: '$items' },
    { $group: { _id: '$items.product', name: { $first: '$items.name' }, qty: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
    { $sort: { qty: -1 } },
    { $limit: limit }
  );
  const data = await Order.aggregate(pipeline);
  res.json({ data });
});

export default router;
