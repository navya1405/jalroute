import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { Incident } from '../../src/models/Incident.js';
import { Node } from '../../src/models/Node.js';
import { Pipe } from '../../src/models/Pipe.js';
import { seed } from '../../src/services/seedService.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

const app = createApp();
const missingId = '000000000000000000000000';
let nodeIds;
let pipeIds;

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  await seed();
  const nodes = await Node.find();
  nodeIds = Object.fromEntries(nodes.map((n) => [n.name, n.id]));
  const names = Object.fromEntries(nodes.map((n) => [n.id, n.name]));
  pipeIds = Object.fromEntries(
    (await Pipe.find()).map((p) => [`${names[p.from]}-${names[p.to]}`, p.id]),
  );
});

const report = (targetType, targetId) =>
  request(app)
    .post('/api/incidents')
    .send({ targetType, targetId, description: 'burst main' });
const failPipe = (name) => report('pipe', pipeIds[name]);
const failNode = (name) => report('node', nodeIds[name]);
const resolve = (id) => request(app).patch(`/api/incidents/${id}/resolve`);
const zones = async () => (await request(app).get('/api/network/status')).body.zones;

const namesIn = (group) => group.map((zone) => zone.name);
const distances = (zone) => [zone.before.distanceKm, zone.after.distanceKm];
const groupNames = (impact) =>
  Object.fromEntries(Object.entries(impact).map(([group, list]) => [group, namesIn(list)]));

describe('failure scenarios on the seed network', () => {
  it('R2-J2 fails: School reroutes and Colony B loses water', async () => {
    const res = await failPipe('R2-J2');
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      targetType: 'pipe',
      targetName: 'R2 - J2',
      status: 'open',
      resolvedAt: null,
    });
    expect(groupNames(res.body.impact)).toEqual({
      unaffected: ['Hospital', 'Colony A'],
      rerouted: ['School'],
      lostWater: ['Colony B'],
      alreadyWithoutWater: [],
      gainedWater: [],
    });

    const [school] = res.body.impact.rerouted;
    expect(distances(school)).toEqual([3, 6]);
    expect(school.before.route.nodeNames).toEqual(['R2', 'J2', 'School']);
    expect(school.after.route.nodeNames).toEqual(['R1', 'J1', 'J2', 'School']);
    expect(res.body.impact.lostWater[0].after).toMatchObject({
      status: 'unserved',
      route: null,
      distanceKm: null,
      reasonCode: 'INSUFFICIENT_SUPPLY',
    });
    expect((await Pipe.findById(pipeIds['R2-J2'])).status).toBe('failed');
  });

  it('R1-J1 fails: Hospital reroutes and both colonies lose water', async () => {
    const { impact } = (await failPipe('R1-J1')).body;
    expect(groupNames(impact)).toEqual({
      unaffected: ['School'],
      rerouted: ['Hospital'],
      lostWater: ['Colony A', 'Colony B'],
      alreadyWithoutWater: [],
      gainedWater: [],
    });
    expect(distances(impact.rerouted[0])).toEqual([3, 6]);
  });

  it.each(['R2-J2', 'R1-J1'])('resolving %s restores every original route', async (name) => {
    const original = await zones();
    const incident = (await failPipe(name)).body;
    expect(await zones()).not.toEqual(original);

    const res = await resolve(incident._id);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'resolved', resolvedAt: expect.any(String) });
    expect(await zones()).toEqual(original);
  });

  it('resolving one of two open incidents leaves the other in effect', async () => {
    await failPipe('R2-J2');
    const onlyFirst = await zones();
    const second = (await failPipe('R1-J1')).body;
    // Compared with the network as it was, with the first failure already in place.
    expect(namesIn(second.impact.alreadyWithoutWater)).toEqual(['Colony B']);
    expect((await zones()).every((z) => z.status === 'unserved')).toBe(true);

    await resolve(second._id);

    expect(await zones()).toEqual(onlyFirst);
    expect((await Pipe.findById(pipeIds['R2-J2'])).status).toBe('failed');
    expect((await Pipe.findById(pipeIds['R1-J1'])).status).toBe('active');
    expect(await Incident.countDocuments({ status: 'open' })).toBe(1);
  });

  it('reports water gained when a failure frees supply', async () => {
    await failPipe('R1-J1');
    const { impact } = (await failNode('Hospital')).body;
    expect(groupNames(impact)).toEqual({
      unaffected: ['School'],
      rerouted: [],
      lostWater: ['Hospital'],
      alreadyWithoutWater: ['Colony B'],
      gainedWater: ['Colony A'],
    });
  });
});

describe('one open incident per target', () => {
  it.each([
    ['pipe', () => pipeIds['R2-J2']],
    ['node', () => nodeIds.J1],
  ])('creates one of two identical %s requests sent at once', async (type, id) => {
    const results = await Promise.all([report(type, id()), report(type, id())]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await Incident.countDocuments()).toBe(1);
  });

  it('refuses a second open incident, but allows one after resolving', async () => {
    const first = (await failPipe('R2-J2')).body;
    const again = await failPipe('R2-J2');
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('CONFLICT');

    await resolve(first._id);
    expect((await failPipe('R2-J2')).status).toBe(201);
  });

  it('is enforced by the database index too', async () => {
    const data = {
      targetType: 'node',
      targetId: nodeIds.J1,
      targetName: 'J1',
      description: 'x',
      impact: {},
    };
    await Incident.create(data);
    await expect(Incident.create(data)).rejects.toMatchObject({ code: 11000 });
  });
});

describe('resolving and errors', () => {
  it('answers 409 when resolving twice, also at once', async () => {
    const { _id } = (await failPipe('R2-J2')).body;
    const results = await Promise.all([resolve(_id), resolve(_id)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await resolve(_id)).status).toBe(409);
  });

  it('answers 404 for a missing target or incident', async () => {
    expect((await report('pipe', missingId)).status).toBe(404);
    expect((await report('node', missingId)).status).toBe(404);
    // A real id of the wrong type is still missing.
    expect((await report('pipe', nodeIds.J1)).status).toBe(404);
    expect((await resolve(missingId)).status).toBe(404);
    expect((await request(app).get(`/api/incidents/${missingId}`)).status).toBe(404);
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('validates the body, the id and the status filter', async () => {
    const body = await request(app)
      .post('/api/incidents')
      .send({ targetType: 'valve', targetId: 'x' });
    expect(body.status).toBe(400);
    expect(body.body.error.details.map((d) => d.field).sort()).toEqual([
      'description',
      'targetId',
      'targetType',
    ]);
    expect((await resolve('abc')).status).toBe(400);
    expect((await request(app).get('/api/incidents?status=closed')).status).toBe(400);
  });

  it('lists incidents, filtered by status, and reads one', async () => {
    const first = (await failPipe('R2-J2')).body;
    const second = (await failPipe('R1-J1')).body;
    await resolve(first._id);

    const ids = async (query) =>
      (await request(app).get(`/api/incidents${query}`)).body.map((i) => i._id);
    expect((await ids('')).sort()).toEqual([first._id, second._id].sort());
    expect(await ids('?status=open')).toEqual([second._id]);
    expect(await ids('?status=resolved')).toEqual([first._id]);
    const one = await request(app).get(`/api/incidents/${second._id}`);
    expect(one.body).toEqual(second);
  });
});

describe('history and deletion', () => {
  it('refuses to delete a target with an open incident', async () => {
    // A node with no pipes, so only the incident can block it.
    const lone = await Node.create({ name: 'Lone', type: 'junction', x: 0, y: 0 });
    const onNode = (await report('node', lone.id)).body;
    const onPipe = (await failPipe('J2-School')).body;
    const nodeUrl = `/api/nodes/${lone.id}`;
    const pipeUrl = `/api/pipes/${pipeIds['J2-School']}`;

    for (const url of [nodeUrl, pipeUrl]) {
      const res = await request(app).delete(url);
      expect(res.status).toBe(409);
      expect(res.body.error.message).toMatch(/open incident/);
    }

    await resolve(onNode._id);
    await resolve(onPipe._id);
    expect((await request(app).delete(nodeUrl)).status).toBe(204);
    expect((await request(app).delete(pipeUrl)).status).toBe(204);
  });

  it('keeps names readable after renames and deletions', async () => {
    const incident = (await failPipe('J2-School')).body;
    await resolve(incident._id);
    await Node.updateOne({ _id: nodeIds.School }, { name: 'Renamed' });
    await Pipe.deleteOne({ _id: pipeIds['J2-School'] });

    const { body } = await request(app).get(`/api/incidents/${incident._id}`);
    expect(body.targetName).toBe('J2 - School');
    expect(body.impact.lostWater[0]).toMatchObject({
      name: 'School',
      before: { reservoirName: 'R2', distanceKm: 3 },
    });
    expect(body.impact).toEqual(incident.impact);
  });
});
