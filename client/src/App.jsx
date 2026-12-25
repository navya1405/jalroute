import { useState } from 'react';
import { DetailsPanel } from './components/DetailsPanel.jsx';
import { Header } from './components/Header.jsx';
import { ImpactPanel } from './components/ImpactPanel.jsx';
import { IncidentList } from './components/IncidentList.jsx';
import { NetworkMap } from './components/NetworkMap.jsx';
import { NodeForm } from './components/NodeForm.jsx';
import { PipeForm } from './components/PipeForm.jsx';
import { Loading, LoadError } from './components/StateMessage.jsx';
import { ZoneTable } from './components/ZoneTable.jsx';
import { ActionProvider, useActionRunner } from './hooks/useAction.js';
import { useDashboard } from './hooks/useDashboard.js';

export function App() {
  const { data, error, loading, refresh } = useDashboard();
  const actions = useActionRunner(refresh);
  const [selection, setSelection] = useState(null);
  const [adding, setAdding] = useState(null); // null, 'node' or 'pipe'
  const [viewed, setViewed] = useState(null); // the incident whose impact is shown

  function select(next) {
    setAdding(null);
    setSelection(next);
  }
  const stopAdding = () => setAdding(null);

  return (
    <ActionProvider value={actions}>
      <Header data={data} />
      {error && (
        <LoadError error={error} hasData={!!data} loading={loading} onRetry={refresh} />
      )}
      {!data && !error && <Loading />}
      {data && (
        <main className="layout">
          <div className="column">
            <section className="panel" aria-labelledby="map-heading">
              <div className="panel-head">
                <h2 id="map-heading">Network</h2>
                <div className="actions">
                  {/* Disabled too: a save in progress would close the newly opened form. */}
                  <button type="button" disabled={actions.busy} onClick={() => setAdding('node')}>
                    Add node
                  </button>
                  <button type="button" disabled={actions.busy} onClick={() => setAdding('pipe')}>
                    Add pipe
                  </button>
                </div>
              </div>
              <NetworkMap
                nodes={data.nodes}
                pipes={data.pipes}
                zones={data.zones}
                selection={selection}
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
            {viewed && <ImpactPanel incident={viewed} onClose={() => setViewed(null)} />}
            <IncidentList incidents={data.incidents} onView={setViewed} />
          </div>
        </main>
      )}
    </ActionProvider>
  );
}
