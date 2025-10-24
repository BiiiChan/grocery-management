import mongoose from 'mongoose';

const GrocerySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'pcs' },
    category: { type: String, default: 'general' },
    purchased: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

export const Grocery = mongoose.model('Grocery', GrocerySchema);
