import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Product } from '../models/Product.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { Offer } from '../models/Offer.js';

const router = Router();

const uploadsDir = path.resolve(process.cwd(), 'server', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-z0-9_-]/gi, '_');
    cb(null, `${Date.now()}_${base}${ext}`);
  }
});
const upload = multer({ storage });

// Public list with search/filter
router.get('/', async (req, res) => {
  const { q, category, minPrice, maxPrice } = req.query;
  const filter = {};
  if (q) filter.$or = [
    { name: { $regex: q, $options: 'i' } },
    { brand: { $regex: q, $options: 'i' } }
  ];
  if (category) filter.category = category;
  if (minPrice || maxPrice) filter.price = { ...(minPrice ? { $gte: Number(minPrice) } : {}), ...(maxPrice ? { $lte: Number(maxPrice) } : {}) };
  const [products, offers] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }),
    Offer.find({ active: true, startAt: { $lte: new Date() }, endAt: { $gte: new Date() } })
  ]);
  const resItems = products.map(p => {
    const applicable = offers.filter(o => (
      (o.products || []).some(id => id.toString() === p._id.toString()) ||
      (o.categories || []).some(cat => String(cat).toLowerCase() === String(p.category || '').toLowerCase())
    ));
    const best = applicable.reduce((acc, o) => Math.max(acc, Number(o.discountPercent || 0)), 0);
    const effectivePrice = best > 0 ? Math.max(0, Math.round((Number(p.price) * (100 - best)))/100) : Number(p.price);
    return { ...p.toObject(), effectivePrice, discountPercent: best };
  });
  res.json(resItems);
});

// Public details
router.get('/:id', async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  const offers = await Offer.find({ active: true, startAt: { $lte: new Date() }, endAt: { $gte: new Date() } });
  const applicable = offers.filter(o => (
    (o.products || []).some(id => id.toString() === p._id.toString()) ||
    (o.categories || []).some(cat => String(cat).toLowerCase() === String(p.category || '').toLowerCase())
  ));
  const best = applicable.reduce((acc, o) => Math.max(acc, Number(o.discountPercent || 0)), 0);
  const effectivePrice = best > 0 ? Math.max(0, Math.round((Number(p.price) * (100 - best)))/100) : Number(p.price);
  res.json({ ...p.toObject(), effectivePrice, discountPercent: best });
});

// Admin create
router.post('/', authRequired, requireRole('admin'), upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';
    const product = await Product.create({ name, description, price, category, stock, imageUrl, createdBy: req.user.id });
    res.status(201).json(product);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Admin update
router.put('/:id', authRequired, requireRole('admin'), upload.single('image'), async (req, res) => {
  try {
    const update = { ...req.body };
    if (req.file) update.imageUrl = `/uploads/${req.file.filename}`;
    const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ error: 'Not found' });
    res.json(product);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Admin delete
router.delete('/:id', authRequired, requireRole('admin'), async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// Admin: low stock
router.get('/low-stock/list', authRequired, requireRole('admin'), async (req, res) => {
  const threshold = Number(req.query.threshold || 10);
  const items = await Product.find({ stock: { $lt: threshold } }).sort({ stock: 1 });
  res.json({ threshold, items });
});

// Reviews: list
router.get('/:id/reviews', async (req, res) => {
  const p = await Product.findById(req.params.id).select('reviews averageRating');
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json({ averageRating: p.averageRating || 0, reviews: p.reviews || [] });
});

// Reviews: add or update by current user
router.post('/:id/reviews', authRequired, async (req, res) => {
  const { rating, comment } = req.body;
  const r = Number(rating);
  if (!r || r < 1 || r > 5) return res.status(400).json({ error: 'Rating 1-5 required' });
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  const idx = p.reviews.findIndex(rv => rv.user.toString() === req.user.id);
  if (idx >= 0) {
    p.reviews[idx].rating = r;
    p.reviews[idx].comment = comment || '';
    p.reviews[idx].createdAt = new Date();
  } else {
    p.reviews.push({ user: req.user.id, rating: r, comment: comment || '' });
  }
  const avg = p.reviews.length ? (p.reviews.reduce((s, rv) => s + Number(rv.rating), 0) / p.reviews.length) : 0;
  p.averageRating = Math.round(avg * 10) / 10;
  await p.save();
  res.status(201).json({ averageRating: p.averageRating, reviews: p.reviews });
});

export default router;
