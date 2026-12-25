import mongoose from 'mongoose';
import { Incident } from '../models/Incident.js';
import { Node } from '../models/Node.js';
import { Pipe } from '../models/Pipe.js';
import { seedNodes, seedPipes } from './seedData.js';

// Only these are ever cleared; anything else in the database is left alone.
const MODELS = [Node, Pipe, Incident];

export class SeedRefused extends Error {}

export async function seed({ reset = false } = {}) {
  // Indexes must exist before the transaction writes to the collections.
  await Promise.all(MODELS.map((model) => model.init()));

  // All or nothing, so a failed reset does not leave the database half empty.
  await mongoose.connection.transaction(async (session) => {
    // One at a time: a transaction session cannot run operations in parallel.
    for (const model of MODELS) {
      if (reset) {
        await model.deleteMany({}, { session });
      } else if (await model.exists({}).session(session)) {
        throw new SeedRefused('The database already has data. Use --reset to replace it.');
      }
    }

    const nodes = await Node.insertMany(seedNodes, { session });
    const ids = new Map(nodes.map((node) => [node.name, node._id]));
    const pipes = seedPipes.map(([from, to, capacity, lengthKm]) => ({
      from: ids.get(from),
      to: ids.get(to),
      capacity,
      lengthKm,
    }));
    await Pipe.insertMany(pipes, { session });
  });
}
