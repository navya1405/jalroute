import mongoose from 'mongoose';
import { STATUSES } from './Node.js';

/** The same key for A-B and B-A, because pipes work in both directions. */
export function pairKey(from, to) {
  return [String(from), String(to)].sort().join(':');
}

const pipeSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'Node', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'Node', required: true },
    capacity: { type: Number, required: true, min: 0 },
    lengthKm: { type: Number, required: true, min: 0 },
    status: { type: String, default: 'active', enum: STATUSES },
    // Backs the unique index, so two requests at once cannot create a duplicate.
    pairKey: { type: String, unique: true, select: false },
  },
  {
    versionKey: false,
    toJSON: {
      transform(doc, ret) {
        delete ret.pairKey;
        return ret;
      },
    },
  },
);

pipeSchema.pre('validate', function setPairKey() {
  this.pairKey = pairKey(this.from, this.to);
});

export const Pipe = mongoose.model('Pipe', pipeSchema);
