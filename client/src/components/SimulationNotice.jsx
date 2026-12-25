import { joinNames } from '../lib/simulation.js';

export function SimulationNotice({ risk, onExit }) {
  const { targetName, lostZones, reroutedZones, demandLost } = risk;

  return (
    <div className="simulation" role="status">
      <p>
        <strong>Simulation: nothing has failed.</strong> If {targetName} failed,{' '}
        {joinNames(lostZones)} would lose water ({demandLost} demand).
        {reroutedZones.length > 0 && ` ${joinNames(reroutedZones)} would be rerouted.`}
      </p>
      <button type="button" onClick={onExit}>
        Exit simulation
      </button>
    </div>
  );
}
