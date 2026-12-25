import { buttonProps } from './mapItem.js';

// A different shape per type, so type never depends on colour.
export function NodeShape({ type }) {
  if (type === 'reservoir') {
    return <rect className="shape" x="-15" y="-15" width="30" height="30" />;
  }
  if (type === 'zone') return <path className="shape" d="M0,-18 L18,14 L-18,14 Z" />;
  return <circle className="shape" r="10" />;
}

export function MapNode({ node, point, noWater, selected, onRoute, onSelect }) {
  const failed = node.status === 'failed';
  const state = [
    failed && 'failed',
    noWater && 'no water',
    onRoute && 'on the highlighted route',
  ]
    .filter(Boolean)
    .join(', ');
  const classes = [
    'map-item',
    'node',
    node.type,
    failed && 'failed',
    selected && 'selected',
    onRoute && 'on-route',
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
      <NodeShape type={node.type} />
      <text y="-30">{node.name}</text>
      {failed && (
        <text className="failed-label" y="36">
          Failed
        </text>
      )}
      {!failed && noWater && <text y="36">No water</text>}
    </g>
  );
}
