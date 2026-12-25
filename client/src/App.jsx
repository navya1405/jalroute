import { useState } from 'react';
import { DetailsPanel } from './components/DetailsPanel.jsx';
import { Header } from './components/Header.jsx';
import { ImpactPanel } from './components/ImpactPanel.jsx';
import { IncidentList } from './components/IncidentList.jsx';
import { NetworkMap } from './components/NetworkMap.jsx';
import { NodeForm } from './components/NodeForm.jsx';
import { PipeForm } from './components/PipeForm.jsx';
import { SimulationNotice } from './components/SimulationNotice.jsx';
import { Loading, LoadError } from './components/StateMessage.jsx';
import { StatusBanner } from './components/StatusBanner.jsx';
import { WeakestPoints } from './components/WeakestPoints.jsx';
import { ZoneTable } from './components/ZoneTable.jsx';
import { ActionProvider, useActionRunner } from './hooks/useAction.js';
import { useDashboard } from './hooks/useDashboard.js';
import { sameItem, weakestPoints } from './lib/simulation.js';

export function App() {
  const { data, error, loading, refresh } = useDashboard();
  const actions = useActionRunner(refresh);
  const [selection, setSelection] = useState(null);
  const [adding, setAdding] = useState(null); // null, 'node' or 'pipe'
  const [viewed, setViewed] = useState(null); // the incident whose impact is shown

  const [simulated, setSimulated] = useState(null); // the item being simulated

  // Looked up in the latest data, so the preview always matches the current network.
  const simulation = data && weakestPoints(data.risks).find((r) => sameItem(simulated, r));
  // End a preview that no longer applies, so it cannot reappear by itself later.
  if (data && simulated && !simulation) setSimulated(null);

  function select(next) {
    setAdding(null);
    setSelection(next);
    setSimulated(null);
  }
  function simulate(risk) {
    const item = { type: risk.targetType, id: risk.targetId };
    select(item);
    setSimulated(item);
  }
  const add = (type) => {
    setSimulated(null);
    setAdding(type);
  };
  const stopAdding = () => setAdding(null);

  return (
    <ActionProvider value={actions}>
      <Header data={data} />
      {error && (
        <LoadError error={error} hasData={!!data} loading={loading} onRetry={refresh} />
      )}
      {!data && !error && <Loading />}
      {data && <StatusBanner zones={data.zones} />}
      {data && (
        <main className="layout">
          <div className="column">
            <section className="panel map-panel" aria-labelledby="map-heading">
              <div className="panel-head">
                <h2 id="map-heading">Network</h2>
                <div className="actions">
                  {/* Disabled too: a save in progress would close the newly opened form. */}
                  <button type="button" disabled={actions.busy} onClick={() => add('node')}>
                    Add node
                  </button>
                  <button type="button" disabled={actions.busy} onClick={() => add('pipe')}>
                    Add pipe
                  </button>
                </div>
              </div>
              {simulation && (
                <SimulationNotice risk={simulation} onExit={() => setSimulated(null)} />
              )}
              <NetworkMap
                nodes={data.nodes}
                pipes={data.pipes}
                zones={data.zones}
                selection={selection}
                simulation={simulation}
                onSelect={select}
              />
            </section>
            <section className="panel" aria-labelledby="zones-heading">
              <h2 id="zones-heading">Zones by priority</h2>
              <ZoneTable zones={data.zones} nodes={data.nodes} onSelect={select} />
            </section>
          </div>
          <div className="column">
            <section className="panel" aria-label="Details">
              {adding === 'node' && <NodeForm onDone={stopAdding} />}
              {adding === 'pipe' && <PipeForm nodes={data.nodes} onDone={stopAdding} />}
              {!adding && selection && (
                // The key resets open forms and errors when the selection changes.
                <DetailsPanel
                  key={selection.id}
                  selection={selection}
                  data={data}
                  onReported={setViewed}
                  onDeleted={() => setSelection(null)}
                />
              )}
              {!adding && !selection && (
                <p className="hint">Select a node or pipe on the map to see its details.</p>
              )}
            </section>
            <WeakestPoints risks={data.risks} simulated={simulated} onSimulate={simulate} />
            {viewed && <ImpactPanel incident={viewed} onClose={() => setViewed(null)} />}
            <IncidentList incidents={data.incidents} onView={setViewed} />
          </div>
        </main>
      )}
    </ActionProvider>
  );
}
