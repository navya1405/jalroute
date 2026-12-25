/**
 * Decides which zones get water and by which route.
 * Zones are served one at a time, most important first. Each takes the shortest
 * route that can carry its full demand, and what it uses is no longer available.
 * Pure: no database, and the input is never changed.
 */

// Decimals are inexact (0.3 - 0.1 is slightly under 0.2), so allow a tiny gap.
const TOLERANCE = 1e-9;

const hasRoom = (available, needed) => available + TOLERANCE >= needed;

// Name, then id, so the same data gives the same answer in any input order.
const byName = (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id);

// Database ids are objects; strings can be compared and used as Map keys.
const toNode = (node) => ({ ...node, id: String(node._id) });
const toPipe = (pipe) => ({
  ...pipe,
  id: String(pipe._id),
  from: String(pipe.from),
  to: String(pipe.to),
});

// Failed items are left out here, so the search never has to check for them.
function buildNetwork(nodes, pipes) {
  const activeNodes = nodes.filter((node) => node.status !== 'failed').sort(byName);
  const nodesById = new Map(activeNodes.map((node) => [node.id, node]));
  const neighbours = new Map(activeNodes.map((node) => [node.id, []]));

  const activePipes = pipes
    .filter((pipe) => pipe.status !== 'failed')
    // A pipe is useless if the node at either end has failed.
    .filter((pipe) => nodesById.has(pipe.from) && nodesById.has(pipe.to))
    .sort((a, b) => a.id.localeCompare(b.id));

  for (const pipe of activePipes) {
    // Water can flow both ways, so each end lists the other.
    neighbours.get(pipe.from).push({ nodeId: pipe.to, pipe });
    neighbours.get(pipe.to).push({ nodeId: pipe.from, pipe });
  }

  return { nodesById, neighbours, pipes: activePipes };
}

// Lower number means more important.
function sortZones(nodes) {
  return nodes
    .filter((node) => node.type === 'zone')
    .sort((a, b) => a.priority - b.priority || byName(a, b));
}

// A plain scan instead of a heap: simpler, and fast enough for a small network.
function pickClosest(network, distances, visited) {
  let closest = null;
  // The Map is in name order, so equal distances go to the first name.
  for (const id of network.nodesById.keys()) {
    if (visited.has(id) || !distances.has(id)) continue;
    if (closest === null || distances.get(id) < distances.get(closest)) closest = id;
  }
  return closest;
}

// The search started at the zone, so walking back from the reservoir
// lists the route in the direction the water flows.
function buildRoute(reservoirId, cameFrom) {
  const nodeIds = [reservoirId];
  const pipeIds = [];
  let step = cameFrom.get(reservoirId);
  while (step) {
    nodeIds.push(step.nodeId);
    pipeIds.push(step.pipeId);
    step = cameFrom.get(step.nodeId);
  }
  return { nodeIds, pipeIds };
}

/**
 * Dijkstra by lengthKm, outward from the zone. Starting at the zone means one
 * search covers every reservoir, and the first suitable one reached is nearest.
 */
function findShortestRoute(network, zoneId, isSuitableReservoir, canUsePipe) {
  const distances = new Map([[zoneId, 0]]);
  const cameFrom = new Map();
  const visited = new Set();

  let current = zoneId;
  while (current !== null) {
    const node = network.nodesById.get(current);
    if (node.type === 'reservoir' && isSuitableReservoir(node)) {
      return {
        reservoirId: current,
        route: buildRoute(current, cameFrom),
        distanceKm: distances.get(current),
      };
    }

    visited.add(current);
    for (const { nodeId, pipe } of network.neighbours.get(current)) {
      if (visited.has(nodeId) || !canUsePipe(pipe)) continue;
      const distance = distances.get(current) + pipe.lengthKm;
      if (!distances.has(nodeId) || distance < distances.get(nodeId)) {
        distances.set(nodeId, distance);
        cameFrom.set(nodeId, { nodeId: current, pipeId: pipe.id });
      }
    }
    current = pickClosest(network, distances, visited);
  }
  return null;
}

// Taken from our own copies, so later zones see less and the input is untouched.
function reserveRoute(found, demand, supplyLeft, capacityLeft) {
  supplyLeft.set(found.reservoirId, supplyLeft.get(found.reservoirId) - demand);
  for (const pipeId of found.route.pipeIds) {
    capacityLeft.set(pipeId, capacityLeft.get(pipeId) - demand);
  }
}

// Relax one limit at a time to find which one stopped the zone.
function explainUnserved(network, zone, supplyLeft) {
  const anyPipe = () => true;

  if (!findShortestRoute(network, zone.id, () => true, anyPipe)) {
    return ['NO_ROUTE', 'No active path connects this zone to a reservoir'];
  }
  const hasSupply = (reservoir) => hasRoom(supplyLeft.get(reservoir.id), zone.demand);
  if (!findShortestRoute(network, zone.id, hasSupply, anyPipe)) {
    return ['INSUFFICIENT_SUPPLY', 'No reachable reservoir has enough supply left'];
  }
  return ['INSUFFICIENT_CAPACITY', 'No route to a reservoir has enough pipe capacity left'];
}

// Served and unserved zones share one shape, so callers need no special cases.
function toResult(zone, found, [reasonCode, reason]) {
  return {
    zoneId: zone.id,
    name: zone.name,
    priority: zone.priority,
    demand: zone.demand,
    status: found ? 'served' : 'unserved',
    reservoirId: found?.reservoirId ?? null,
    route: found?.route ?? null,
    distanceKm: found?.distanceKm ?? null,
    reasonCode,
    reason,
  };
}

export function allocate(nodes, pipes) {
  const allNodes = nodes.map(toNode);
  const network = buildNetwork(allNodes, pipes.map(toPipe));

  const supplyLeft = new Map(
    allNodes.filter((n) => n.type === 'reservoir').map((n) => [n.id, n.supply]),
  );
  const capacityLeft = new Map(network.pipes.map((p) => [p.id, p.capacity]));

  // Failed zones are in this list too: they must still be reported.
  return sortZones(allNodes).map((zone) => {
    if (zone.status === 'failed') {
      return toResult(zone, null, ['ZONE_FAILED', 'The zone itself has failed']);
    }

    const found = findShortestRoute(
      network,
      zone.id,
      (reservoir) => hasRoom(supplyLeft.get(reservoir.id), zone.demand),
      (pipe) => hasRoom(capacityLeft.get(pipe.id), zone.demand),
    );
    if (!found) return toResult(zone, null, explainUnserved(network, zone, supplyLeft));

    reserveRoute(found, zone.demand, supplyLeft, capacityLeft);
    return toResult(zone, found, ['SERVED', 'Served by the shortest route with room']);
  });
}
