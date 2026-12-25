import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { Node } from '../../src/models/Node.js';
import { Pipe } from '../../src/models/Pipe.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

const app = createApp();
const getStatus = () => request(app).get('/api/network/status');

beforeAll(startDb);
beforeEach(clearDb);
afterAll(stopDb);

describe('GET /api/network/status', () => {
  it('returns no zones for an empty network', async () => {
    const res = await getStatus();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ zones: [] });
  });

  it('follows the pipe statuses stored in the database', async () => {
    const [r, j, z] = await Node.create([
      { name: 'R', type: 'reservoir', supply: 100, x: 0, y: 0 },
      { name: 'J', type: 'junction', x: 1, y: 0 },
      { name: 'Z', type: 'zone', demand: 10, priority: 1, x: 2, y: 0 },
    ]);
    const [direct, first, second] = await Pipe.create([
      { from: r._id, to: z._id, capacity: 50, lengthKm: 1 },
      { from: r._id, to: j._id, capacity: 50, lengthKm: 2 },
      { from: j._id, to: z._id, capacity: 50, lengthKm: 2 },
    ]);

    const before = await getStatus();
    expect(before.body.zones).toEqual([
      expect.objectContaining({
        zoneId: z.id,
        status: 'served',
        reservoirId: r.id,
        route: { nodeIds: [r.id, z.id], pipeIds: [direct.id] },
        distanceKm: 1,
      }),
    ]);

    await Pipe.updateOne({ _id: direct._id }, { status: 'failed' });

    const after = await getStatus();
    expect(after.body.zones[0]).toMatchObject({
      route: { nodeIds: [r.id, j.id, z.id], pipeIds: [first.id, second.id] },
      distanceKm: 4,
    });
  });
});
