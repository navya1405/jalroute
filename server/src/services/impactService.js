/** Describes what a failure changes, by comparing two allocations. Pure. */

// Which group a zone falls in depends only on whether it had and has water, and by which route.
function groupOf(before, after) {
  if (before.status === 'served' && after.status === 'served') {
    const sameRoute = before.route.pipeIds.join() === after.route.pipeIds.join();
    return sameRoute ? 'unaffected' : 'rerouted';
  }
  if (before.status === 'served') return 'lostWater';
  // A failure can free supply or capacity that another zone was using.
  if (after.status === 'served') return 'gainedWater';
  return 'alreadyWithoutWater';
}

// Names are copied in, so the record still reads well after later edits or deletions.
function describeSupply(result, names) {
  const { status, reasonCode, reason, reservoirId, route, distanceKm } = result;
  return {
    status,
    reasonCode,
    reason,
    reservoirName: reservoirId ? names.get(reservoirId) : null,
    route: route && { ...route, nodeNames: route.nodeIds.map((id) => names.get(id)) },
    distanceKm,
  };
}

export function compareAllocations(nodes, before, after) {
  const names = new Map(nodes.map((node) => [String(node._id), node.name]));
  const afterById = new Map(after.map((result) => [result.zoneId, result]));
  const impact = {
    unaffected: [],
    rerouted: [],
    lostWater: [],
    alreadyWithoutWater: [],
    gainedWater: [],
  };

  for (const old of before) {
    const current = afterById.get(old.zoneId);
    const { zoneId, name, priority, demand } = old;
    impact[groupOf(old, current)].push({
      zoneId,
      name,
      priority,
      demand,
      before: describeSupply(old, names),
      after: describeSupply(current, names),
    });
  }
  return impact;
}
