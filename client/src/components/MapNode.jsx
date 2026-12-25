import { EFFECT_TEXT } from '../lib/simulation.js';
import { buttonProps } from './mapItem.js';

// A different shape per type, so type never depends on colour.
export function NodeShape({ type, dry }) {
  if (type === 'reservoir') {
    return <rect className="shape" x="-15" y="-15" width="30" height="30" />;
  }
  if (type === 'zone') {
    return (
      <>
        <path className="shape" d="M0,-18 L18,14 L-18,14 Z" />
        {/* The slash marks "no water" for people who cannot tell the colours apart. */}
        {dry && <line className="slash" x1="-8" y1="10" x2="7" y2="-3" />}
      </>
    );
  }
  return <circle className="shape" r="10" />;
}

export function MapNode({ node, point, noWater, selected, onRoute, effect, onSelect }) {
  const failed = node.status === 'failed';
  // A failed zone has its own look, so "dry" is only for working zones without water.
  const dry = node.type === 'zone' && !failed && noWater;
  const state = [
    failed && 'failed',
    noWater && 'no water',
    onRoute && 'on the highlighted route',
    effect && `simulation: ${EFFECT_TEXT[effect].toLowerCase()}`,
  ]
    .filter(Boolean)
    .join(', ');
  const classes = [
    'map-item',
    'node',
    node.type,
    failed && 'failed',
    dry && 'dry',
    selected && 'selected',
    onRoute && 'on-route',
    effect && `sim-${effect}`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <g
      className={classes}
      transform={`translate(${point.x} ${point.y})`}
      {...buttonProps(
        `${node.type} ${node.name}${state && `, ${state}`}`,
        selected,
        onSelect,
      )}
    >
      <circle className="ring" r="26" />
      {effect && <circle className="sim-ring" r="32" />}
      <NodeShape type={node.type} dry={dry} />
      <text y="-30">{node.name}</text>
      {effect && (
        <text className="sim-label" y="48">
          {EFFECT_TEXT[effect]}
        </text>
      )}
      {failed && (
        <text className="failed-label" y="36">
          Failed
        </text>
      )}
      {!failed && noWater && <text y="36">No water</text>}
    </g>
  );
}
