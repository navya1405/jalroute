import { useState } from 'react';
import { reportFailure } from '../api.js';
import { useAction } from '../hooks/useAction.js';
import { Field } from './Field.jsx';
import { FormActions } from './FormActions.jsx';
import { fieldErrors, FormError } from './FormError.jsx';

export function ReportFailureForm({ targetType, targetId, onReported, onCancel }) {
  const [description, setDescription] = useState('');
  const [missing, setMissing] = useState(false);
  const { busy, error, run } = useAction();

  async function submit(event) {
    event.preventDefault();
    const empty = !description.trim();
    setMissing(empty);
    if (empty) return;

    const { ok, result } = await run(() =>
      reportFailure({ targetType, targetId, description }),
    );
    if (ok) onReported(result);
  }

  return (
    <form onSubmit={submit} noValidate>
      <FormError error={error} fields={['description']} />
      <Field
        label="Description"
        as="textarea"
        rows={3}
        required
        autoFocus
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        error={missing ? 'is required' : fieldErrors(error).description}
      />
      <FormActions busy={busy} label="Send report" onCancel={onCancel} />
    </form>
  );
}
