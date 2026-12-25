import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Incident } from '../../src/models/Incident.js';
import { Node } from '../../src/models/Node.js';
import { Pipe } from '../../src/models/Pipe.js';
import { getStatus } from '../../src/services/networkService.js';
import { seed, SeedRefused } from '../../src/services/seedService.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

beforeAll(startDb);
beforeEach(clearDb);
afterAll(stopDb);

const counts = () =>
  Promise.all([Node, Pipe, Incident].map((model) => model.countDocuments()));

describe('seed', () => {
  it('loads a network in which every zone is served', async () => {
    await seed();
    expect(await counts()).toEqual([8, 7, 0]);
    const { zones } = await getStatus();
    expect(zones.map((z) => [z.name, z.status, z.distanceKm])).toEqual([
      ['Hospital', 'served', 3],
      ['School', 'served', 3],
      ['Colony A', 'served', 4],
      ['Colony B', 'served', 4],
    ]);
    // The duplicate-pipe check depends on this hidden key.
    expect(await Pipe.countDocuments({ pairKey: { $exists: true } })).toBe(7);
  });

  it('refuses when data exists, and changes nothing', async () => {
    await Node.create({ name: 'Mine', type: 'junction', x: 0, y: 0 });
    await expect(seed()).rejects.toThrow(SeedRefused);
    expect(await counts()).toEqual([1, 0, 0]);
  });

  it('refuses when only an incident exists', async () => {
    await Incident.create({
      targetType: 'node',
      targetId: new mongoose.Types.ObjectId(),
      targetName: 'Old',
      description: 'history',
      status: 'resolved',
      impact: {},
    });
    await expect(seed()).rejects.toThrow(SeedRefused);
  });

  it('with reset, replaces nodes, pipes and incidents only', async () => {
    const other = mongoose.connection.collection('unrelated');
    await other.insertOne({ keep: true });
    await seed();
    await Node.create({ name: 'Mine', type: 'junction', x: 0, y: 0 });

    await seed({ reset: true });

    expect(await counts()).toEqual([8, 7, 0]);
    expect(await Node.exists({ name: 'Mine' })).toBeNull();
    expect(await other.countDocuments()).toBe(1);
  });
});
