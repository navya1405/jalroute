import { labelPosition } from '../lib/network.js';
import { buttonProps } from './mapItem.js';

export function MapPipe(props) {
  const { pipe, label, from, to, selected, onRoute, flowFrom, flowTo, simulated, onSelect } =
    props;
  const failed = pipe.status === 'failed';
  const ends = { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
  const text = `${pipe.capacity} cap · ${pipe.lengthKm} km`;
  const textAt = labelPosition(from, to, text);
  const failedAt = labelPosition(from, to, 'Failed', -1);
  const details = `capacity ${pipe.capacity}, ${pipe.lengthKm} km`;
  const state = [
    failed && 'failed',
    onRoute && 'on the highlighted route',
    simulated && 'simulation: simulated',
  ]
    .filter(Boolean)
    .join(', ');

  const classes = [
    'map-item',
    'pipe',
    failed && 'failed',
    onRoute && 'on-route',
    simulated && 'sim-target',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <g
      className={classes}
      {...buttonProps(
        `Pipe ${label}, ${details}${state && `, ${state}`}`,
        selected,
        onSelect,
      )}
    >
      {/* A wide invisible line makes a thin pipe easy to hit and shows focus. */}
      <line className="hit" {...ends} />
      <line className="line" {...ends} />
      {/* Drawn from the upstream end, so the dots move the way the water does. */}
      {flowFrom && (
        <line
          className="flow"
          aria-hidden="true"
          x1={flowFrom.x}
          y1={flowFrom.y}
          x2={flowTo.x}
          y2={flowTo.y}
        />
      )}
      {simulated && (
        <>
          <line className="sim-line" {...ends} />
          <text
            className="sim-label"
            x={failedAt.x}
            y={failedAt.y}
            dominantBaseline="central"
          >
            Simulated
          </text>
        </>
      )}
      <text x={textAt.x} y={textAt.y} dominantBaseline="central">
        {text}
      </text>
      {failed && (
        <text
          className="failed-label"
          x={failedAt.x}
          y={failedAt.y}
          dominantBaseline="central"
        >
          Failed
        </text>
      )}
    </g>
  );
}
