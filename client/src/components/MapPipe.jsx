import { labelPosition } from '../lib/network.js';
import { buttonProps } from './mapItem.js';

export function MapPipe({ pipe, label, from, to, selected, onRoute, onSelect }) {
  const failed = pipe.status === 'failed';
  const ends = { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
  const text = `${pipe.capacity} cap · ${pipe.lengthKm} km`;
  const textAt = labelPosition(from, to, text);
  const failedAt = labelPosition(from, to, 'Failed', -1);
  const details = `capacity ${pipe.capacity}, ${pipe.lengthKm} km`;
  const state = [failed && 'failed', onRoute && 'on the highlighted route']
    .filter(Boolean)
    .join(', ');

  const classes = ['map-item', 'pipe', failed && 'failed', onRoute && 'on-route']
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
