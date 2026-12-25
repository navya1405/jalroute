import { joinNames, sameItem, weakestPoints } from '../lib/simulation.js';

export function WeakestPoints({ risks, simulated, onSimulate }) {
  const top = weakestPoints(risks);

  return (
    <section className="panel" aria-labelledby="weakest-heading">
      <h2 id="weakest-heading">Weakest points</h2>
      <p className="hint">What a single failure would cut off. Choose one to simulate it.</p>
      {!top.length && <p className="hint">No single failure would cut off more water.</p>}
      <ol className="risks">
        {top.map((risk) => (
          <li key={risk.targetId}>
            <button
              type="button"
              aria-pressed={sameItem(simulated, risk)}
              onClick={() => onSimulate(risk)}
            >
              <strong>
                {risk.targetType === 'pipe' ? 'Pipe ' : ''}
                {risk.targetName}
              </strong>{' '}
              {/* The space keeps a screen reader from joining name and number. */}
              <span>
                {risk.demandLost} demand lost: {joinNames(risk.lostZones)}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
