import mongoose from 'mongoose'

const OfferSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  discountPercent: { type: Number, required: true, min: 1, max: 100 },
  categories: [{ type: String }],
  products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  startAt: { type: Date, required: true },
  endAt: { type: Date, required: true },
  active: { type: Boolean, default: true }
}, { timestamps: true })

export const Offer = mongoose.model('Offer', OfferSchema)
