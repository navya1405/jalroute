import { describe, expect, it } from 'vitest';
import { rankRisks } from '../../src/services/riskService.js';
import { seedNodes, seedPipes } from '../../src/services/seedData.js';

// The seed network as plain objects, with each node's name as its id.
const nodes = () => seedNodes.map((node) => ({ ...node, _id: node.name, status: 'active' }));
const pipes = () =>
  seedPipes.map(([from, to, capacity, lengthKm]) => ({
    _id: `${from}-${to}`,
    from,
    to,
    capacity,
    lengthKm,
    status: 'active',
  }));
const names = (zones) => zones.map((zone) => zone.name);

describe('rankRisks on the seed network', () => {
  it('ranks by demand lost, then priority lost, then name', () => {
    const risks = rankRisks(nodes(), pipes());
    expect(risks.map((r) => [r.targetName, r.demandLost])).toEqual([
      ['R1', 90],
      ['R1 - J1', 90],
      // Both lose 60: J1 cuts off a priority 1 zone, J2 only priority 2 and 3.
      ['J1', 60],
      ['J2', 60],
      ['J2 - Colony B', 50],
      ['R2', 50],
      ['R2 - J2', 50],
      ['J1 - Colony A', 40],
      ['J1 - Hospital', 20],
      ['J2 - School', 10],
      ['J1 - J2', 0],
    ]);
  });

  it('lists the zones lost and rerouted', () => {
    const r1 = rankRisks(nodes(), pipes())[0];
    expect(r1).toMatchObject({ targetType: 'node', targetId: 'R1' });
    expect(names(r1.lostZones)).toEqual(['Colony A', 'Colony B']);
    expect(names(r1.reroutedZones)).toEqual(['Hospital']);
  });

  it('skips failed items and works from the current state', () => {
    const current = pipes().map((p) => (p._id === 'R2-J2' ? { ...p, status: 'failed' } : p));
    const down = nodes().map((n) => (n.name === 'J2' ? { ...n, status: 'failed' } : n));

    const risks = rankRisks(down, current);
    const listed = risks.map((r) => r.targetName);
    expect(listed).not.toContain('R2 - J2');
    expect(listed).not.toContain('J2');
    // Colony B and School are already without water, so no failure can cost them again.
    const r1 = risks.find((r) => r.targetName === 'R1');
    expect(names(r1.lostZones)).toEqual(['Hospital', 'Colony A']);
  });

  it('does not change its input', () => {
    const input = { nodes: nodes(), pipes: pipes() };
    const before = structuredClone(input);
    rankRisks(input.nodes, input.pipes);
    expect(input).toEqual(before);
  });
});
