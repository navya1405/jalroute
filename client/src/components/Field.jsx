import { useId } from 'react';

/** A labelled input with its server message beside it. */
export function Field({ label, error, as: Control = 'input', ...props }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && (
        <p className="field-error" id={errorId}>
          {label} {error}
        </p>
      )}
    </div>
  );
}
