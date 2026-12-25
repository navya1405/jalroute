import { useEffect, useRef } from 'react';
import { routeText } from '../lib/network.js';

const GROUPS = [
  ['lostWater', 'Lost water'],
  ['rerouted', 'Rerouted'],
  ['gainedWater', 'Gained water'],
  ['alreadyWithoutWater', 'Already without water'],
  ['unaffected', 'Unaffected'],
];

function supplyText({ status, route, distanceKm, reason }) {
  if (status !== 'served') return `No water: ${reason}`;
  return `${routeText(route.nodeNames)} (${distanceKm} km)`;
}

export function ImpactPanel({ incident, onClose }) {
  const heading = useRef(null);

  // Move there, so keyboard and small-screen users see the result of their report.
  useEffect(() => {
    heading.current.focus();
  }, [incident._id]);

  return (
    <section className="panel" aria-labelledby="impact-heading">
      <h2 id="impact-heading" tabIndex={-1} ref={heading}>
        Impact of {incident.targetName} failure
      </h2>
      <p>{incident.description}</p>
      <p className="hint">As recorded when the failure was reported.</p>
      {GROUPS.map(([key, title]) => {
        const zones = incident.impact[key] ?? [];
        return (
          <div key={key}>
            <h3>
              {title} ({zones.length})
            </h3>
            <ul className="impact">
              {zones.map((zone) => (
                <li key={zone.zoneId}>
                  <strong>{zone.name}</strong>
                  <span>Before: {supplyText(zone.before)}</span>
                  <span>After: {supplyText(zone.after)}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <button type="button" onClick={onClose}>
        Close impact
      </button>
    </section>
  );
}
