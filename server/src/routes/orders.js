import { Router } from 'express';
import { authRequired, requireRole } from '../middleware/auth.js';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';

const router = Router();

// Create order from current user's cart
router.post('/checkout', authRequired, async (req, res) => {
  try {
    const { address, phone } = req.body;
    if (!address || !phone) return res.status(400).json({ error: 'Address and phone required' });

    let cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    if (!cart || cart.items.length === 0) return res.status(400).json({ error: 'Cart is empty' });

    const items = cart.items.map(i => ({
      product: i.product._id,
      name: i.product.name,
      price: i.priceSnapshot,
      quantity: i.quantity
    }));
    const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

    const order = await Order.create({ user: req.user.id, items, total, address, phone, status: 'Pending' });

    // Clear cart (stock adjustments already handled during cart operations)
    cart.items = [];
    await cart.save();

    const io = req.app.get('io');
    if (io) io.to(`user:${req.user.id}`).emit('cart:update', cart);

    res.status(201).json(order);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// User order history
router.get('/my', authRequired, async (req, res) => {
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
  res.json(orders);
});

// Admin list all orders
router.get('/', authRequired, requireRole('admin'), async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).populate('user', 'name email');
  res.json(orders);
});

// Admin update status
router.put('/:id/status', authRequired, requireRole('admin'), async (req, res) => {
  const { status } = req.body;
  if (!['Pending', 'Shipped', 'Delivered'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!order) return res.status(404).json({ error: 'Not found' });
  res.json(order);
});

export default router;
