/** Finds the weakest points: what each single failure would do if it happened now. */
import { Node } from '../models/Node.js';
import { Pipe } from '../models/Pipe.js';
import { allocate } from './allocationService.js';
import { compareAllocations } from './impactService.js';
import { nameTarget, withFailed } from './targets.js';

// Lower than any real priority, for items that cut nothing off.
const NO_ZONE = 4;

const brief = ({ zoneId, name, priority, demand }) => ({ zoneId, name, priority, demand });
const mostImportant = (risk) =>
  Math.min(NO_ZONE, ...risk.lostZones.map((zone) => zone.priority));

// Most demand lost, then the most important zone lost, then name.
const byDamage = (a, b) =>
  b.demandLost - a.demandLost ||
  mostImportant(a) - mostImportant(b) ||
  a.targetName.localeCompare(b.targetName);

// Zones are what we protect, so only the parts that carry water to them are tried.
// Failed items are skipped: they cannot fail again.
function candidates(nodes, pipes) {
  const working = (item) => item.status !== 'failed';
  return [
    ...nodes
      .filter((node) => working(node) && node.type !== 'zone')
      .map((target) => ({ targetType: 'node', target })),
    ...pipes.filter(working).map((target) => ({ targetType: 'pipe', target })),
  ];
}

/** Pure: allocates once for now, then once per candidate. */
export function rankRisks(nodes, pipes) {
  const now = allocate(nodes, pipes);

  return candidates(nodes, pipes)
    .map(({ targetType, target }) => {
      const after =
        targetType === 'node'
          ? allocate(withFailed(nodes, target._id), pipes)
          : allocate(nodes, withFailed(pipes, target._id));
      const impact = compareAllocations(nodes, now, after);
      return {
        targetType,
        targetId: String(target._id),
        targetName: nameTarget(targetType, target, nodes),
        demandLost: impact.lostWater.reduce((total, zone) => total + zone.demand, 0),
        lostZones: impact.lostWater.map(brief),
        reroutedZones: impact.rerouted.map(brief),
      };
    })
    .sort(byDamage);
}

// Only reads: a simulation must never change the network.
export async function getRisks() {
  const [nodes, pipes] = await Promise.all([Node.find().lean(), Pipe.find().lean()]);
  return { risks: rankRisks(nodes, pipes) };
}
