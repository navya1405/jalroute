import { Node } from '../models/Node.js';
import { Pipe } from '../models/Pipe.js';
import { allocate } from './allocationService.js';

// Loading lives here so the allocation stays free of the database.
export async function getStatus() {
  // lean() gives plain objects, which is all the allocation needs.
  const [nodes, pipes] = await Promise.all([Node.find().lean(), Pipe.find().lean()]);
  return { zones: allocate(nodes, pipes) };
}
