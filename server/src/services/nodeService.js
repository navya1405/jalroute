import { Node } from '../models/Node.js';
import { Pipe } from '../models/Pipe.js';
import { AppError } from '../utils/AppError.js';
import { assertNoOpenIncident } from './incidentService.js';

// An edit replaces every editable field, so omitted optional ones return to these.
const DEFAULTS = { supply: 0, demand: 0, priority: 3 };

async function findNode(id) {
  const node = await Node.findById(id);
  if (!node) throw AppError.notFound('Node not found');
  return node;
}

export function listNodes() {
  return Node.find().sort({ name: 1, _id: 1 });
}

export function createNode(data) {
  return Node.create(data);
}

export async function updateNode(id, data) {
  const node = await findNode(id);
  node.set({ ...DEFAULTS, ...data });
  return node.save();
}

export async function deleteNode(id) {
  const node = await findNode(id);
  await assertNoOpenIncident('node', node._id);
  if (await Pipe.exists({ $or: [{ from: node._id }, { to: node._id }] })) {
    throw AppError.conflict('Delete the pipes connected to this node first');
  }
  await node.deleteOne();
}
