import { namesById, nodeName, routeText } from '../lib/network.js';
import { ScrollArea } from './ScrollArea.jsx';

const HEADINGS = [
  'Zone',
  'Priority',
  'Status',
  'Demand',
  'Reservoir',
  'Route',
  'Distance',
  'Reason if unserved',
];

export function ZoneTable({ zones, nodes, onSelect }) {
  if (!zones.length) return <p className="state">No zones yet.</p>;

  const names = namesById(nodes);
  const sorted = [...zones].sort(
    (a, b) => a.priority - b.priority || a.name.localeCompare(b.name),
  );

  return (
    // Focusable, so the keyboard can scroll a table wider than the screen.
    <ScrollArea
      className="table-scroll"
      role="region"
      aria-label="Zone table"
      tabIndex={0}
      hint="Scroll sideways to see the whole table."
    >
      <table>
        <thead>
          <tr>
            {HEADINGS.map((heading) => (
              <th key={heading} scope="col">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((zone) => {
            const served = zone.status === 'served';
            return (
              <tr key={zone.zoneId}>
                <th scope="row" className="zone-name">
                  <button
                    type="button"
                    className="link"
                    onClick={() => onSelect({ type: 'node', id: zone.zoneId })}
                  >
                    {zone.name}
                  </button>
                </th>
                <td>{zone.priority}</td>
                <td className={served ? '' : 'strong'}>{served ? '✓ Served' : '✕ Unserved'}</td>
                <td>{zone.demand}</td>
                <td>{served ? nodeName(names, zone.reservoirId) : '–'}</td>
                <td>
                  {served
                    ? routeText(zone.route.nodeIds.map((id) => nodeName(names, id)))
                    : '–'}
                </td>
                <td>{served ? `${zone.distanceKm} km` : '–'}</td>
                <td>{served ? '–' : zone.reason}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </ScrollArea>
  );
}
