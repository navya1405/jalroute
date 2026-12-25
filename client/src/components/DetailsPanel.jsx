import { useState } from 'react';
import { deleteNode, deletePipe } from '../api.js';
import { useAction } from '../hooks/useAction.js';
import { namesById, pipeName } from '../lib/network.js';
import { FormError } from './FormError.jsx';
import { ItemFacts } from './ItemFacts.jsx';
import { NodeForm } from './NodeForm.jsx';
import { PipeForm } from './PipeForm.jsx';
import { ReportFailureForm } from './ReportFailureForm.jsx';

export function DetailsPanel({ selection, data, onReported, onDeleted }) {
  // Which form is open: null, 'report' or 'edit'.
  const [form, setForm] = useState(null);
  const { busy, error, run } = useAction();

  const isNode = selection.type === 'node';
  const item = (isNode ? data.nodes : data.pipes).find((i) => i._id === selection.id);
  if (!item) return null;

  const name = isNode ? item.name : pipeName(item, namesById(data.nodes));
  const close = () => setForm(null);
  const hasOpenIncident = data.incidents.some(
    (i) => i.status === 'open' && i.targetId === item._id,
  );

  async function remove() {
    if (!window.confirm(`Delete ${selection.type} ${name}? This cannot be undone.`)) return;
    const { ok } = await run(() => (isNode ? deleteNode : deletePipe)(item._id));
    if (ok) onDeleted();
  }

  if (form === 'edit') {
    return isNode ? (
      <NodeForm node={item} onDone={close} />
    ) : (
      <PipeForm pipe={item} nodes={data.nodes} onDone={close} />
    );
  }

  return (
    <div>
      <h2>
        {isNode ? 'Node' : 'Pipe'}: {name}
      </h2>
      <ItemFacts
        type={selection.type}
        item={item}
        zone={data.zones.find((z) => z.zoneId === item._id)}
      />
      <FormError error={error} />
      <div className="actions">
        <button
          type="button"
          className="primary"
          disabled={busy || hasOpenIncident}
          onClick={() => setForm('report')}
        >
          Report failure
        </button>
        <button type="button" disabled={busy} onClick={() => setForm('edit')}>
          Edit
        </button>
        <button type="button" disabled={busy} onClick={remove}>
          Delete
        </button>
      </div>
      {hasOpenIncident && (
        <p className="hint">This has an open incident. Resolve it to report again.</p>
      )}
      {form === 'report' && !hasOpenIncident && (
        <ReportFailureForm
          targetType={selection.type}
          targetId={item._id}
          onCancel={close}
          onReported={(incident) => {
            close();
            onReported(incident);
          }}
        />
      )}
    </div>
  );
}
