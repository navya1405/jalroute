import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { Node } from '../../src/models/Node.js';
import { Pipe } from '../../src/models/Pipe.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

const app = createApp();
const zone = { name: 'Zone A', type: 'zone', demand: 10, priority: 1, x: 1, y: 2 };
const missingId = '000000000000000000000000';

beforeAll(startDb);
beforeEach(clearDb);
afterAll(stopDb);

const fields = (res) => res.body.error.details.map((d) => d.field).sort();

describe('/api/nodes', () => {
  it('creates a node and lists it', async () => {
    const created = await request(app).post('/api/nodes').send(zone);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ ...zone, supply: 0, status: 'active' });

    const list = await request(app).get('/api/nodes');
    expect(list.status).toBe(200);
    expect(list.body.map((n) => n._id)).toEqual([created.body._id]);
  });

  it('reports every missing field', async () => {
    const res = await request(app).post('/api/nodes').send({ type: 'zone' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(fields(res)).toEqual(['demand', 'name', 'priority', 'x', 'y']);
  });

  it('requires supply for a reservoir', async () => {
    const res = await request(app)
      .post('/api/nodes')
      .send({ name: 'R', type: 'reservoir', x: 0, y: 0 });
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['supply']);
  });

  it('rejects bad values, unknown fields and status', async () => {
    const res = await request(app)
      .post('/api/nodes')
      .send({ ...zone, name: ' ', demand: -1, priority: '1', x: null, status: 'failed', foo: 1 });
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['demand', 'foo', 'name', 'priority', 'status', 'x']);
    expect(await Node.countDocuments()).toBe(0);
  });

  it('rejects a request with no JSON body', async () => {
    const res = await request(app).post('/api/nodes');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('replaces the editable fields on edit and keeps the status', async () => {
    const node = await Node.create({ ...zone, status: 'failed' });
    const res = await request(app)
      .put(`/api/nodes/${node.id}`)
      .send({ name: 'Junction 1', type: 'junction', x: 5, y: 6 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: 'Junction 1',
      type: 'junction',
      demand: 0,
      priority: 3,
      status: 'failed',
    });
  });

  it('deletes a node', async () => {
    const node = await Node.create(zone);
    const res = await request(app).delete(`/api/nodes/${node.id}`);
    expect(res.status).toBe(204);
    expect(await Node.countDocuments()).toBe(0);
  });

  it('refuses to delete a node that has pipes, at either end', async () => {
    const [a, b] = await Node.create([zone, { ...zone, name: 'Zone B' }]);
    await Pipe.create({ from: a._id, to: b._id, capacity: 5, lengthKm: 1 });
    for (const node of [a, b]) {
      const res = await request(app).delete(`/api/nodes/${node.id}`);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    }
    expect(await Node.countDocuments()).toBe(2);
  });

  it('answers 404 for a missing node and 400 for a bad id', async () => {
    expect((await request(app).put(`/api/nodes/${missingId}`).send(zone)).status).toBe(404);
    expect((await request(app).delete(`/api/nodes/${missingId}`)).status).toBe(404);
    const bad = await request(app).delete('/api/nodes/abc');
    expect(bad.status).toBe(400);
    expect(fields(bad)).toEqual(['id']);
  });
});
