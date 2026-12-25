import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

const app = createApp();

beforeAll(async () => {
  await startDb();
  await clearDb();
});
afterAll(stopDb);

async function create(path, body) {
  const res = await request(app).post(path).send(body);
  expect(res.status).toBe(201);
  return res.body;
}
const status = async () => (await request(app).get('/api/network/status')).body.zones;

describe('full flow through the API', () => {
  it('builds a network, fails a pipe, resolves it and recovers', async () => {
    const node = (data) => create('/api/nodes', { x: 0, y: 0, ...data });
    const source = await node({ name: 'Source', type: 'reservoir', supply: 30 });
    const joint = await node({ name: 'Joint', type: 'junction' });
    const clinic = await node({ name: 'Clinic', type: 'zone', demand: 20, priority: 1 });
    const market = await node({ name: 'Market', type: 'zone', demand: 10, priority: 2 });

    const pipe = (from, to, capacity, lengthKm) =>
      create('/api/pipes', { from: from._id, to: to._id, capacity, lengthKm });
    const direct = await pipe(source, clinic, 30, 1);
    await pipe(source, joint, 20, 2);
    await pipe(joint, clinic, 20, 2);
    await pipe(joint, market, 10, 1);

    const original = await status();
    expect(original.map((z) => [z.name, z.status, z.distanceKm])).toEqual([
      ['Clinic', 'served', 1],
      ['Market', 'served', 3],
    ]);

    const incident = await create('/api/incidents', {
      targetType: 'pipe',
      targetId: direct._id,
      description: 'Main burst',
    });
    // Clinic takes the long way and fills the shared pipe, leaving none for Market.
    expect(incident.impact.rerouted.map((z) => z.name)).toEqual(['Clinic']);
    expect(incident.impact.lostWater.map((z) => z.name)).toEqual(['Market']);
    const during = await status();
    expect(during.map((z) => [z.name, z.status, z.distanceKm])).toEqual([
      ['Clinic', 'served', 4],
      ['Market', 'unserved', null],
    ]);
    expect(during[1].reasonCode).toBe('INSUFFICIENT_CAPACITY');

    const resolved = await request(app).patch(`/api/incidents/${incident._id}/resolve`);
    expect(resolved.status).toBe(200);
    expect(await status()).toEqual(original);
  });
});
