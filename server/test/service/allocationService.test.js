import { describe, expect, it } from 'vitest';
import { allocate } from '../../src/services/allocationService.js';

// Short builders: each node's id is its name, so expected routes are readable.
const node = (name, type, extra = {}) => ({ _id: name, name, type, status: 'active', ...extra });
const reservoir = (name, supply, extra) => node(name, 'reservoir', { supply, ...extra });
const junction = (name, extra) => node(name, 'junction', extra);
const zone = (name, demand, priority = 1, extra) =>
  node(name, 'zone', { demand, priority, ...extra });
const pipe = (from, to, lengthKm = 1, capacity = 100, extra = {}) => ({
  _id: `${from}-${to}`,
  from,
  to,
  lengthKm,
  capacity,
  status: 'active',
  ...extra,
});
const failed = { status: 'failed' };

const byZone = (results) => Object.fromEntries(results.map((r) => [r.name, r]));

// Two ways from R to Z: through A (2 km) or through B (6 km).
const loopNodes = () => [reservoir('R', 100), junction('A'), junction('B'), zone('Z', 10)];
const loopPipes = (extraForA = {}) => [
  pipe('R', 'A', 1, 100, extraForA),
  pipe('A', 'Z', 1),
  pipe('R', 'B', 3),
  pipe('B', 'Z', 3),
];

describe('allocate', () => {
  it('serves a zone by the shortest route when supply is normal', () => {
    const [result] = allocate(loopNodes(), loopPipes());
    expect(result).toEqual({
      zoneId: 'Z',
      name: 'Z',
      priority: 1,
      demand: 10,
      status: 'served',
      reservoirId: 'R',
      route: { nodeIds: ['R', 'A', 'Z'], pipeIds: ['R-A', 'A-Z'] },
      distanceKm: 2,
      reasonCode: 'SERVED',
      reason: expect.any(String),
    });
  });

  it('reroutes after a pipe failure', () => {
    const [result] = allocate(loopNodes(), loopPipes(failed));
    expect(result.route.nodeIds).toEqual(['R', 'B', 'Z']);
    expect(result.distanceKm).toBe(6);
  });

  it('serves the higher priority first', () => {
    // "A" sorts first by name, but "B" is more important.
    const results = allocate(
      [reservoir('R', 10), zone('A', 10, 2), zone('B', 10, 1)],
      [pipe('R', 'A'), pipe('R', 'B')],
    );
    expect(results.map((r) => [r.name, r.status])).toEqual([
      ['B', 'served'],
      ['A', 'unserved'],
    ]);
  });

  it('serves zones of equal priority in name order', () => {
    const results = allocate(
      [reservoir('R', 10), zone('North', 10), zone('East', 10)],
      [pipe('R', 'North'), pipe('R', 'East')],
    );
    expect(results.map((r) => [r.name, r.status])).toEqual([
      ['East', 'served'],
      ['North', 'unserved'],
    ]);
  });

  it('respects pipe capacity shared between zones', () => {
    const nodes = [reservoir('R', 100), junction('J'), zone('A', 6), zone('B', 6)];
    const pipes = [pipe('R', 'J', 1, 10), pipe('J', 'A'), pipe('J', 'B')];
    const results = byZone(allocate(nodes, pipes));
    expect(results.A.status).toBe('served');
    expect(results.B).toMatchObject({
      status: 'unserved',
      reasonCode: 'INSUFFICIENT_CAPACITY',
      route: null,
      distanceKm: null,
    });
  });

  it('takes a longer route when the shortest is too small', () => {
    const pipes = loopPipes();
    pipes[0].capacity = 9;
    const [result] = allocate(loopNodes(), pipes);
    expect(result.route.nodeIds).toEqual(['R', 'B', 'Z']);
  });

  it('respects reservoir supply and moves to the next reservoir', () => {
    const nodes = [reservoir('Near', 10), reservoir('Far', 10), zone('A', 10), zone('B', 10)];
    const pipes = [pipe('Near', 'A', 1), pipe('Near', 'B', 1), pipe('Far', 'B', 5)];
    const results = byZone(allocate(nodes, pipes));
    expect(results.A.reservoirId).toBe('Near');
    expect(results.B.reservoirId).toBe('Far');
  });

  it('reports insufficient supply, with no partial delivery', () => {
    const [result] = allocate([reservoir('R', 9), zone('Z', 10)], [pipe('R', 'Z')]);
    expect(result).toMatchObject({ status: 'unserved', reasonCode: 'INSUFFICIENT_SUPPLY' });
  });

  it('accepts an exact fit despite decimal rounding', () => {
    const results = allocate(
      [reservoir('R', 0.3), zone('A', 0.1), zone('B', 0.2)],
      [pipe('R', 'A'), pipe('R', 'B')],
    );
    expect(results.map((r) => r.status)).toEqual(['served', 'served']);
  });

  it('does not pass water through a failed node', () => {
    const nodes = loopNodes();
    nodes[1].status = 'failed';
    const [result] = allocate(nodes, loopPipes());
    expect(result.route.nodeIds).toEqual(['R', 'B', 'Z']);
  });

  it('lists a failed zone as unserved', () => {
    const results = allocate(
      [reservoir('R', 10), zone('Down', 10, 1, failed), zone('Up', 10, 2)],
      [pipe('R', 'Down'), pipe('R', 'Up')],
    );
    expect(results[0]).toMatchObject({
      name: 'Down',
      status: 'unserved',
      reasonCode: 'ZONE_FAILED',
    });
    // The failed zone must not use up supply.
    expect(results[1].status).toBe('served');
  });

  it('reports no route, including when the only reservoir has failed', () => {
    const cutOff = allocate([reservoir('R', 10), zone('Z', 5)], []);
    const noSource = allocate([reservoir('R', 10, failed), zone('Z', 5)], [pipe('R', 'Z')]);
    for (const [result] of [cutOff, noSource]) {
      expect(result).toMatchObject({ status: 'unserved', reasonCode: 'NO_ROUTE', route: null });
    }
  });

  it('uses a pipe in either direction', () => {
    const [result] = allocate([reservoir('R', 10), zone('Z', 5)], [pipe('Z', 'R')]);
    expect(result.route).toEqual({ nodeIds: ['R', 'Z'], pipeIds: ['Z-R'] });
  });

  it('does not change its input', () => {
    const nodes = loopNodes();
    const pipes = loopPipes();
    const before = structuredClone({ nodes, pipes });
    // Freezing makes any write throw, including a sort of the arrays.
    for (const list of [nodes, pipes]) {
      list.forEach(Object.freeze);
      Object.freeze(list);
    }
    allocate(nodes, pipes);
    expect({ nodes, pipes }).toEqual(before);
  });
});
