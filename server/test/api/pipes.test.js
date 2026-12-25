import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { Node } from '../../src/models/Node.js';
import { Pipe } from '../../src/models/Pipe.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

const app = createApp();
const missingId = '000000000000000000000000';
let a;
let b;
let c;

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  [a, b, c] = (
    await Node.create(
      ['A', 'B', 'C'].map((name) => ({ name, type: 'junction', x: 0, y: 0 })),
    )
  ).map((node) => node.id);
});

const body = (from, to) => ({ from, to, capacity: 50, lengthKm: 2.5 });
const post = (data) => request(app).post('/api/pipes').send(data);
const fields = (res) => res.body.error.details.map((d) => d.field).sort();

describe('/api/pipes', () => {
  it('creates a pipe and lists it without internal fields', async () => {
    const created = await post(body(a, b));
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ ...body(a, b), status: 'active' });
    expect(created.body).not.toHaveProperty('pairKey');

    const list = await request(app).get('/api/pipes');
    expect(list.body).toEqual([created.body]);
  });

  it('rejects missing and non-positive values', async () => {
    const res = await post({ from: 'x', capacity: 0, lengthKm: -1, status: 'failed' });
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['capacity', 'from', 'lengthKm', 'status', 'to']);
  });

  it('rejects a pipe from a node to itself', async () => {
    const res = await post(body(a, a.toUpperCase()));
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['to']);
  });

  it('rejects an end that does not exist', async () => {
    const res = await post(body(a, missingId));
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual(['to']);
  });

  it('rejects a duplicate in either direction', async () => {
    await post(body(a, b));
    for (const data of [body(a, b), body(b, a), body(b.toUpperCase(), a)]) {
      const res = await post(data);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    }
    expect(await Pipe.countDocuments()).toBe(1);
  });

  it('keeps one pipe when two duplicates arrive at once', async () => {
    const results = await Promise.all([post(body(a, b)), post(body(b, a))]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await Pipe.countDocuments()).toBe(1);
  });

  it('edits a pipe, but not into a duplicate', async () => {
    const first = await post(body(a, b));
    await post(body(b, c));
    const url = `/api/pipes/${first.body._id}`;

    const reversed = await request(app).put(url).send({ ...body(b, a), capacity: 70 });
    expect(reversed.status).toBe(200);
    expect(reversed.body).toMatchObject({ from: b, to: a, capacity: 70 });

    const duplicate = await request(app).put(url).send(body(c, b));
    expect(duplicate.status).toBe(409);
  });

  it('frees the pair when a pipe is deleted', async () => {
    const first = await post(body(a, b));
    expect((await request(app).delete(`/api/pipes/${first.body._id}`)).status).toBe(204);
    expect((await post(body(b, a))).status).toBe(201);
  });

  it('answers 404 for a missing pipe', async () => {
    const put = await request(app).put(`/api/pipes/${missingId}`).send(body(a, b));
    expect(put.status).toBe(404);
    expect((await request(app).delete(`/api/pipes/${missingId}`)).status).toBe(404);
  });
});
