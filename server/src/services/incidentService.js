import mongoose from 'mongoose';
import { Incident } from '../models/Incident.js';
import { Node } from '../models/Node.js';
import { Pipe } from '../models/Pipe.js';
import { AppError } from '../utils/AppError.js';
import { allocate } from './allocationService.js';
import { compareAllocations } from './impactService.js';

const TARGET_MODELS = { node: Node, pipe: Pipe };
const ALREADY_OPEN = 'This target already has an open incident';

function nameTarget(targetType, target, nodes) {
  if (targetType === 'node') return target.name;
  const nameOf = (id) => nodes.find((node) => String(node._id) === String(id))?.name;
  return `${nameOf(target.from)} - ${nameOf(target.to)}`;
}

// A copy with one item failed, so the effect is known before anything is written.
function withFailed(items, targetId) {
  return items.map((item) =>
    String(item._id) === String(targetId) ? { ...item, status: 'failed' } : item,
  );
}

export function listIncidents(status) {
  return Incident.find(status ? { status } : {}).sort({ createdAt: -1, _id: -1 });
}

export async function getIncident(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw AppError.notFound('Incident not found');
  return incident;
}

// The incident and the target's status are saved together or not at all.
// The transaction may be retried, so everything is read again inside it.
async function openIncident(session, { targetType, targetId, description }) {
  const Model = TARGET_MODELS[targetType];
  const target = await Model.findById(targetId).session(session);
  if (!target) throw AppError.notFound(`The ${targetType} was not found`);

  const open = { targetType, targetId: target._id, status: 'open' };
  if (await Incident.exists(open).session(session)) throw AppError.conflict(ALREADY_OPEN);

  const nodes = await Node.find().session(session).lean();
  const pipes = await Pipe.find().session(session).lean();
  const before = allocate(nodes, pipes);
  const after =
    targetType === 'node'
      ? allocate(withFailed(nodes, target._id), pipes)
      : allocate(nodes, withFailed(pipes, target._id));

  await Model.updateOne({ _id: target._id }, { status: 'failed' }, { session });
  const [incident] = await Incident.create(
    [
      {
        ...open,
        targetName: nameTarget(targetType, target, nodes),
        description,
        impact: compareAllocations(nodes, before, after),
      },
    ],
    { session },
  );
  return incident;
}

export async function createIncident(data) {
  let incident;
  try {
    await mongoose.connection.transaction(async (session) => {
      incident = await openIncident(session, data);
    });
  } catch (error) {
    // The unique index decides when two identical requests pass the check together.
    if (error.code === 11000) throw AppError.conflict(ALREADY_OPEN);
    throw error;
  }
  return incident;
}

export async function resolveIncident(id) {
  let incident;
  await mongoose.connection.transaction(async (session) => {
    incident = await Incident.findById(id).session(session);
    if (!incident) throw AppError.notFound('Incident not found');
    if (incident.status === 'resolved') {
      throw AppError.conflict('This incident is already resolved');
    }

    incident.set({ status: 'resolved', resolvedAt: new Date() });
    await incident.save({ session });
    // Only this target: others with open incidents stay failed.
    await TARGET_MODELS[incident.targetType].updateOne(
      { _id: incident.targetId },
      { status: 'active' },
      { session },
    );
  });
  return incident;
}

// Used before deleting, so an open incident never points at nothing.
export async function assertNoOpenIncident(targetType, targetId) {
  if (await Incident.exists({ targetType, targetId, status: 'open' })) {
    throw AppError.conflict(`Resolve the open incident on this ${targetType} first`);
  }
}
