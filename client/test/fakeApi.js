import { vi } from 'vitest';

export const nodes = [
  { _id: 'r1', name: 'R1', type: 'reservoir', supply: 100, demand: 0, priority: 3, x: 0, y: 0, status: 'active' },
  { _id: 'h', name: 'Hospital', type: 'zone', supply: 0, demand: 20, priority: 1, x: 200, y: 0, status: 'active' },
  { _id: 's', name: 'School', type: 'zone', supply: 0, demand: 10, priority: 2, x: 200, y: 100, status: 'active' },
];

export const pipes = [
  { _id: 'p1', from: 'r1', to: 'h', capacity: 30, lengthKm: 1, status: 'active' },
  { _id: 'p2', from: 'r1', to: 's', capacity: 20, lengthKm: 2, status: 'failed' },
];

export const zones = [
  { zoneId: 'h', name: 'Hospital', priority: 1, demand: 20, status: 'served', reservoirId: 'r1', route: { nodeIds: ['r1', 'h'], pipeIds: ['p1'] }, distanceKm: 1, reason: 'Served' },
  { zoneId: 's', name: 'School', priority: 2, demand: 10, status: 'unserved', reservoirId: null, route: null, distanceKm: null, reason: 'No active path connects this zone to a reservoir' },
];

const json = (status, body) => ({
  ok: status < 400,
  status,
  json: async () => body,
});

/**
 * Replaces fetch. `respond` maps "METHOD /path" to [status, body] or a function;
 * anything not listed is answered from the data above.
 */
export function fakeApi(respond = {}) {
  const reads = {
    'GET /api/nodes': [200, nodes],
    'GET /api/pipes': [200, pipes],
    'GET /api/network/status': [200, { zones }],
    'GET /api/incidents': [200, []],
    'GET /api/network/risks': [200, { risks: [] }],
  };
  const calls = [];
  vi.stubGlobal('fetch', async (url, { method = 'GET', body } = {}) => {
    const key = `${method} ${url}`;
    calls.push({ key, body: body && JSON.parse(body) });
    const answer = respond[key] ?? reads[key];
    if (!answer) throw new Error(`Unexpected call: ${key}`);
    const [status, data] = typeof answer === 'function' ? await answer() : answer;
    return json(status, data);
  });
  return calls;
}
