import mongoose from 'mongoose';

export const TARGET_TYPES = ['node', 'pipe'];
export const INCIDENT_STATUSES = ['open', 'resolved'];

const incidentSchema = new mongoose.Schema(
  {
    targetType: { type: String, required: true, enum: TARGET_TYPES },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    // A copy of the name, so history reads well after the target is edited or deleted.
    targetName: { type: String, required: true },
    description: { type: String, required: true, trim: true },
    status: { type: String, default: 'open', enum: INCIDENT_STATUSES },
    // A snapshot taken when the incident was reported; never recalculated.
    impact: { type: mongoose.Schema.Types.Mixed, required: true },
    createdAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date, default: null },
  },
  { versionKey: false },
);

// One open incident per target. Resolved ones are outside the index, so history can repeat.
incidentSchema.index(
  { targetType: 1, targetId: 1 },
  { unique: true, partialFilterExpression: { status: 'open' } },
);

export const Incident = mongoose.model('Incident', incidentSchema);
