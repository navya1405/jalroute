import mongoose from 'mongoose';

export const NODE_TYPES = ['reservoir', 'junction', 'zone'];
export const STATUSES = ['active', 'failed'];

const nodeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, required: true, enum: NODE_TYPES },
    supply: { type: Number, default: 0, min: 0 },
    demand: { type: Number, default: 0, min: 0 },
    priority: { type: Number, default: 3, enum: [1, 2, 3] },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    status: { type: String, default: 'active', enum: STATUSES },
  },
  { versionKey: false },
);

export const Node = mongoose.model('Node', nodeSchema);
