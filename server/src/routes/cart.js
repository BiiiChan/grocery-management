import { Router } from 'express';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { Offer } from '../models/Offer.js';

const router = Router();

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
}

async function getEffectivePrice(product) {
  const now = new Date();
  const offers = await Offer.find({ active: true, startAt: { $lte: now }, endAt: { $gte: now } });
  const applicable = offers.filter(o => (
    (o.products || []).some(id => id.toString() === product._id.toString()) ||
    (o.categories || []).some(cat => String(cat).toLowerCase() === String(product.category || '').toLowerCase())
  ));
  const best = applicable.reduce((acc, o) => Math.max(acc, Number(o.discountPercent || 0)), 0);
  const eff = best > 0 ? Math.max(0, Math.round((Number(product.price) * (100 - best)))/100) : Number(product.price);
  return eff;
}

router.get('/', async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  const io = req.app.get('io');
  if (io) io.to(`user:${req.user.id}`).emit('cart:update', cart);
  res.json(cart);
});

router.post('/add', async (req, res) => {
  const { productId, quantity } = req.body;
  const qty = Math.max(1, Number(quantity || 1));
  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  if (product.stock < qty) return res.status(400).json({ error: 'Insufficient stock' });

  const cart = await getOrCreateCart(req.user.id);
  const idx = cart.items.findIndex(i => i.product.toString() === productId);
  if (idx >= 0) {
    cart.items[idx].quantity += qty;
    cart.items[idx].priceSnapshot = await getEffectivePrice(product);
  } else {
    cart.items.push({ product: product._id, quantity: qty, priceSnapshot: await getEffectivePrice(product) });
  }
  await cart.save();

  product.stock -= qty;
  await product.save();

  await cart.populate('items.product');
  const io = req.app.get('io');
  if (io) io.to(`user:${req.user.id}`).emit('cart:update', cart);
  res.status(201).json(cart);
});

router.put('/item/:productId', async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;
  const newQty = Math.max(0, Number(quantity || 0));
  const cart = await getOrCreateCart(req.user.id);
  const idx = cart.items.findIndex(i => i.product.toString() === productId);
  if (idx < 0) return res.status(404).json({ error: 'Item not in cart' });

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  const currentQty = cart.items[idx].quantity;
  const diff = newQty - currentQty;
  if (diff > 0 && product.stock < diff) return res.status(400).json({ error: 'Insufficient stock' });

  if (newQty === 0) {
    cart.items.splice(idx, 1);
  } else {
    cart.items[idx].quantity = newQty;
    cart.items[idx].priceSnapshot = await getEffectivePrice(product);
  }
  await cart.save();

  product.stock -= diff; // if diff negative, stock increases
  await product.save();

  await cart.populate('items.product');
  const io2 = req.app.get('io');
  if (io2) io2.to(`user:${req.user.id}`).emit('cart:update', cart);
  res.json(cart);
});

router.delete('/item/:productId', async (req, res) => {
  const { productId } = req.params;
  const cart = await getOrCreateCart(req.user.id);
  const idx = cart.items.findIndex(i => i.product.toString() === productId);
  if (idx < 0) return res.status(404).json({ error: 'Item not in cart' });
  const qty = cart.items[idx].quantity;
  cart.items.splice(idx, 1);
  await cart.save();

  const product = await Product.findById(productId);
  if (product) { product.stock += qty; await product.save(); }

  await cart.populate('items.product');
  const io3 = req.app.get('io');
  if (io3) io3.to(`user:${req.user.id}`).emit('cart:update', cart);
  res.json(cart);
});

router.post('/clear', async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  // restore stock
  for (const item of cart.items) {
    const p = await Product.findById(item.product);
    if (p) { p.stock += item.quantity; await p.save(); }
  }
  cart.items = [];
  await cart.save();
  const io4 = req.app.get('io');
  if (io4) io4.to(`user:${req.user.id}`).emit('cart:update', cart);
  res.json(cart);
});

export default router;
