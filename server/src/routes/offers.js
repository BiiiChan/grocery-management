import { Router } from 'express'
import { Offer } from '../models/Offer.js'
import { authRequired, requireRole } from '../middleware/auth.js'

const router = Router()

function nowUtc() { return new Date() }

router.get('/', authRequired, requireRole('admin'), async (req, res) => {
  const items = await Offer.find().sort({ createdAt: -1 })
  res.json(items)
})

router.get('/active', async (req, res) => {
  const now = nowUtc()
  const items = await Offer.find({ active: true, startAt: { $lte: now }, endAt: { $gte: now } })
  res.json(items)
})

router.post('/', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const offer = await Offer.create(req.body)
    res.status(201).json(offer)
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

router.put('/:id', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const offer = await Offer.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!offer) return res.status(404).json({ error: 'Not found' })
    res.json(offer)
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

router.delete('/:id', authRequired, requireRole('admin'), async (req, res) => {
  const r = await Offer.findByIdAndDelete(req.params.id)
  if (!r) return res.status(404).json({ error: 'Not found' })
  res.json({ ok: true })
})

export default router
