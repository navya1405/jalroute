import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { Incident } from '../../src/models/Incident.js';
import { Node } from '../../src/models/Node.js';
import { Pipe } from '../../src/models/Pipe.js';
import { seed } from '../../src/services/seedService.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';

const app = createApp();
const getRisks = async () => (await request(app).get('/api/network/risks')).body.risks;
const everything = () =>
  Promise.all([Node, Pipe, Incident].map((model) => model.find().sort({ _id: 1 }).lean()));

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  await seed();
});

describe('GET /api/network/risks', () => {
  it('returns the ranking for the seed network', async () => {
    const risks = await getRisks();
    expect(risks.slice(0, 5).map((r) => [r.targetName, r.demandLost])).toEqual([
      ['R1', 90],
      ['R1 - J1', 90],
      ['J1', 60],
      ['J2', 60],
      ['J2 - Colony B', 50],
    ]);
    expect(risks).toHaveLength(11);
  });

  it('changes no data', async () => {
    const before = await everything();
    await getRisks();
    expect(await everything()).toEqual(before);
  });

  it('skips an item with a reported failure', async () => {
    const pipe = await Pipe.findOne().sort({ _id: 1 });
    await request(app)
      .post('/api/incidents')
      .send({ targetType: 'pipe', targetId: pipe.id, description: 'burst' });
    const risks = await getRisks();
    expect(risks.map((r) => r.targetId)).not.toContain(pipe.id);
    expect(risks).toHaveLength(10);
  });

  it('is empty for an empty network', async () => {
    await clearDb();
    expect(await getRisks()).toEqual([]);
  });
});
