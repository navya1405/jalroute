import { mapLayout, namesById, pipeName } from '../lib/network.js';
import { simulatedEffect } from '../lib/simulation.js';
import { MapNode, NodeShape } from './MapNode.jsx';
import { MapPipe } from './MapPipe.jsx';
import { ScrollArea } from './ScrollArea.jsx';

const LEGEND = ['reservoir', 'junction', 'zone'];

function Legend() {
  return (
    <ul className="legend">
      {LEGEND.map((type) => (
        <li key={type}>
          <svg viewBox="-20 -20 40 40" aria-hidden="true" className={`node ${type}`}>
            <NodeShape type={type} />
          </svg>
          {type}
        </li>
      ))}
      <li>
        <svg viewBox="-20 -20 40 40" aria-hidden="true" className="node zone dry">
          <NodeShape type="zone" dry />
        </svg>
        zone with no water (slash)
      </li>
      <li>Red dashed: failed</li>
      <li>Thick line: selected zone’s route</li>
    </ul>
  );
}

export function NetworkMap({ nodes, pipes, zones, selection, simulation, onSelect }) {
  if (!nodes.length) {
    return <p className="state">No nodes yet. Add a node to start your network.</p>;
  }

  const { width, height, points } = mapLayout(nodes);
  const names = namesById(nodes);
  // A pipe whose node has not loaded cannot be drawn yet.
  const drawable = pipes.filter((pipe) => points.has(pipe.from) && points.has(pipe.to));
  const unserved = new Set(zones.filter((z) => z.status !== 'served').map((z) => z.zoneId));
  // Only a selected, served zone has a route to highlight.
  const route = zones.find((z) => z.zoneId === selection?.id)?.route;
  const routePipes = new Set(route?.pipeIds);
  const routeNodes = new Set(route?.nodeIds);
  // Route nodes run reservoir to zone, so the earlier end of each pipe is upstream.
  const upstream = new Map(route?.pipeIds.map((id, i) => [id, route.nodeIds[i]]));
  const isSelected = (type, id) => selection?.type === type && selection.id === id;

  return (
    <>
      <ScrollArea className="map-scroll" hint="Scroll sideways to see the whole map.">
        <svg
          className="map"
          viewBox={`0 0 ${width} ${height}`}
          // Allowed to grow past its natural size, so the map fills the main column.
          style={{ maxWidth: width * 1.4 }}
          role="group"
          aria-label="Network map"
        >
          {drawable.map((pipe) => (
            <MapPipe
              key={pipe._id}
              pipe={pipe}
              label={pipeName(pipe, names)}
              from={points.get(pipe.from)}
              to={points.get(pipe.to)}
              selected={isSelected('pipe', pipe._id)}
              onRoute={routePipes.has(pipe._id)}
              flowFrom={points.get(upstream.get(pipe._id))}
              flowTo={points.get(
                upstream.get(pipe._id) === pipe.from ? pipe.to : pipe.from,
              )}
              simulated={
                simulation?.targetType === 'pipe' && simulation.targetId === pipe._id
              }
              onSelect={() => onSelect({ type: 'pipe', id: pipe._id })}
            />
          ))}
          {nodes.map((node) => (
            <MapNode
              key={node._id}
              node={node}
              point={points.get(node._id)}
              noWater={unserved.has(node._id)}
              selected={isSelected('node', node._id)}
              onRoute={routeNodes.has(node._id)}
              effect={simulatedEffect(simulation, node._id)}
              onSelect={() => onSelect({ type: 'node', id: node._id })}
            />
          ))}
        </svg>
      </ScrollArea>
      <Legend />
    </>
  );
}
