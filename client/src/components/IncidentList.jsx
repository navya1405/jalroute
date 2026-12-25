import { useState } from 'react';
import { resolveIncident } from '../api.js';
import { useAction } from '../hooks/useAction.js';
import { FormError } from './FormError.jsx';

export function IncidentList({ incidents, onView }) {
  const [filter, setFilter] = useState('open');
  const { busy, error, run } = useAction();
  const shown = incidents.filter((incident) => incident.status === filter);

  return (
    <section className="panel" aria-labelledby="incidents-heading">
      <h2 id="incidents-heading">Incidents</h2>
      <fieldset className="filter">
        <legend>Show</legend>
        {['open', 'resolved'].map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="incident-filter"
              checked={filter === value}
              onChange={() => setFilter(value)}
            />
            {value}
          </label>
        ))}
      </fieldset>
      <FormError error={error} />
      {!shown.length && <p className="hint">No {filter} incidents.</p>}
      <ul className="incidents">
        {shown.map((incident) => (
          <li key={incident._id}>
            <strong>{incident.targetName}</strong>
            <span>{incident.description}</span>
            <span className="hint">
              {incident.status}, reported {new Date(incident.createdAt).toLocaleString()}
            </span>
            <div className="actions">
              <button type="button" onClick={() => onView(incident)}>
                View impact
              </button>
              {incident.status === 'open' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => resolveIncident(incident._id))}
                >
                  Resolve
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
