import { createPipe, updatePipe } from '../api.js';
import { useForm } from '../hooks/useForm.js';
import { pipeBody } from '../lib/network.js';
import { Field } from './Field.jsx';
import { FormActions } from './FormActions.jsx';
import { fieldErrors, FormError } from './FormError.jsx';

const FIELDS = ['from', 'to', 'capacity', 'lengthKm'];

function toValues(pipe) {
  if (!pipe) return { from: '', to: '', capacity: '', lengthKm: '' };
  return {
    from: pipe.from,
    to: pipe.to,
    capacity: String(pipe.capacity),
    lengthKm: String(pipe.lengthKm),
  };
}

export function PipeForm({ pipe, nodes, onDone }) {
  const save = (values) =>
    pipe ? updatePipe(pipe._id, pipeBody(values)) : createPipe(pipeBody(values));
  const form = useForm(toValues(pipe), save, onDone);
  const errors = fieldErrors(form.error);

  const options = (
    <>
      <option value="">Choose a node</option>
      {nodes.map((node) => (
        <option key={node._id} value={node._id}>
          {node.name}
        </option>
      ))}
    </>
  );

  return (
    <form onSubmit={form.submit} noValidate>
      <h2>{pipe ? 'Edit pipe' : 'Add pipe'}</h2>
      <FormError error={form.error} fields={FIELDS} />
      <Field label="From" error={errors.from} as="select" {...form.bind('from')} autoFocus>
        {options}
      </Field>
      <Field label="To" error={errors.to} as="select" {...form.bind('to')}>
        {options}
      </Field>
      <Field
        label="Capacity"
        type="number"
        error={errors.capacity}
        {...form.bind('capacity')}
      />
      <Field
        label="Length (km)"
        type="number"
        error={errors.lengthKm}
        {...form.bind('lengthKm')}
      />
      <FormActions busy={form.busy} label="Save pipe" onCancel={onDone} />
    </form>
  );
}
