import { useState } from 'react';
import { useAction } from './useAction.js';

/** Form values plus saving them; onSaved runs only when the server accepts. */
export function useForm(initialValues, save, onSaved) {
  const [values, setValues] = useState(initialValues);
  const action = useAction();

  const bind = (name) => ({
    name,
    value: values[name],
    onChange: (event) => setValues((old) => ({ ...old, [name]: event.target.value })),
  });

  async function submit(event) {
    event.preventDefault();
    const { ok, result } = await action.run(() => save(values));
    if (ok) onSaved(result);
  }

  return { values, bind, submit, busy: action.busy, error: action.error };
}
