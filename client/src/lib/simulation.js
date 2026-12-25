// Wording and lookups for the "what if it failed" preview.

export const sameItem = (a, b) => a?.type === b?.targetType && a?.id === b?.targetId;

/** The risks worth showing: those that would cut someone off, worst first. */
export const weakestPoints = (risks) => risks.filter((risk) => risk.demandLost > 0).slice(0, 5);

export function joinNames(zones) {
  const names = zones.map((zone) => zone.name);
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/** What the preview says about one node: the item itself, or a zone it would affect. */
export function simulatedEffect(risk, nodeId) {
  if (!risk) return undefined;
  if (risk.targetType === 'node' && risk.targetId === nodeId) return 'target';
  if (risk.lostZones.some((zone) => zone.zoneId === nodeId)) return 'lost';
  if (risk.reroutedZones.some((zone) => zone.zoneId === nodeId)) return 'rerouted';
  return undefined;
}

export const EFFECT_TEXT = {
  target: 'Simulated',
  lost: 'Would lose water',
  rerouted: 'Would reroute',
};
