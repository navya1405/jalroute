import { createNode, updateNode } from '../api.js';
import { useForm } from '../hooks/useForm.js';
import { nodeBody } from '../lib/network.js';
import { Field } from './Field.jsx';
import { FormActions } from './FormActions.jsx';
import { fieldErrors, FormError } from './FormError.jsx';

const BLANK = {
  name: '',
  type: 'junction',
  supply: '',
  demand: '',
  priority: '3',
  x: '',
  y: '',
};

// Inputs hold strings; a hidden field starts empty so switching type asks for it.
function toValues(node) {
  if (!node) return BLANK;
  return {
    name: node.name,
    type: node.type,
    supply: node.type === 'reservoir' ? String(node.supply) : '',
    demand: node.type === 'zone' ? String(node.demand) : '',
    priority: String(node.priority),
    x: String(node.x),
    y: String(node.y),
  };
}

export function NodeForm({ node, onDone }) {
  const save = (values) =>
    node ? updateNode(node._id, nodeBody(values)) : createNode(nodeBody(values));
  const form = useForm(toValues(node), save, onDone);
  const errors = fieldErrors(form.error);
  const { type } = form.values;

  const shown = ['name', 'type', 'x', 'y'];
  if (type === 'reservoir') shown.push('supply');
  if (type === 'zone') shown.push('demand', 'priority');

  return (
    <form onSubmit={form.submit} noValidate>
      <h2>{node ? `Edit ${node.name}` : 'Add node'}</h2>
      <FormError error={form.error} fields={shown} />
      <Field label="Name" error={errors.name} {...form.bind('name')} autoFocus />
      <Field label="Type" error={errors.type} as="select" {...form.bind('type')}>
        <option value="reservoir">Reservoir</option>
        <option value="junction">Junction</option>
        <option value="zone">Zone</option>
      </Field>
      {type === 'reservoir' && (
        <Field label="Supply" type="number" error={errors.supply} {...form.bind('supply')} />
      )}
      {type === 'zone' && (
        <>
          <Field label="Demand" type="number" error={errors.demand} {...form.bind('demand')} />
          <Field
            label="Priority"
            error={errors.priority}
            as="select"
            {...form.bind('priority')}
          >
            <option value="1">1 (highest)</option>
            <option value="2">2</option>
            <option value="3">3 (lowest)</option>
          </Field>
        </>
      )}
      <Field label="X position" type="number" error={errors.x} {...form.bind('x')} />
      <Field label="Y position" type="number" error={errors.y} {...form.bind('y')} />
      <FormActions busy={form.busy} label="Save node" onCancel={onDone} />
    </form>
  );
}
