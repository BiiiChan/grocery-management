import { Router } from 'express';
import { Grocery } from '../models/Grocery.js';

const router = Router();

router.get('/', async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const filter = isAdmin ? {} : { createdBy: req.user.id };
  const items = await Grocery.find(filter).sort({ createdAt: -1 });
  res.json(items);
});

router.post('/', async (req, res) => {
  try {
    const body = { ...req.body, createdBy: req.user.id };
    const doc = await Grocery.create(body);
    res.status(201).json(doc);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/seed', async (req, res) => {
  const samples = [
    { name: 'Milk', quantity: 2, unit: 'L', category: 'dairy', purchased: false },
    { name: 'Eggs', quantity: 12, unit: 'pcs', category: 'dairy', purchased: false },
    { name: 'Apples', quantity: 6, unit: 'pcs', category: 'fruits', purchased: false },
    { name: 'Bread', quantity: 1, unit: 'loaf', category: 'bakery', purchased: false },
    { name: 'Tomatoes', quantity: 4, unit: 'pcs', category: 'vegetables', purchased: false }
  ];
  const docs = await Grocery.insertMany(samples.map(s => ({ ...s, createdBy: req.user.id })));
  res.status(201).json(docs);
});

router.get('/:id', async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const item = await Grocery.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  if (!isAdmin && item.createdBy.toString() !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
  res.json(item);
});

router.put('/:id', async (req, res) => {
  try {
    const isAdmin = req.user?.role === 'admin';
    const query = isAdmin ? { _id: req.params.id } : { _id: req.params.id, createdBy: req.user.id };
    const item = await Grocery.findOneAndUpdate(query, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json(item);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/:id', async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const query = isAdmin ? { _id: req.params.id } : { _id: req.params.id, createdBy: req.user.id };
  const item = await Grocery.findOneAndDelete(query);
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

export default router;
