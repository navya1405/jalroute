export const fieldErrors = (error) =>
  Object.fromEntries((error?.details ?? []).map((d) => [d.field, d.message]));

/** Shows whatever cannot sit beside a field, such as a duplicate pipe. */
export function FormError({ error, fields = [] }) {
  if (!error) return null;

  const details = error.details ?? [];
  const elsewhere = details.filter((d) => !fields.includes(d.field));
  const summary =
    details.length && !elsewhere.length ? 'Check the highlighted fields.' : error.message;

  return (
    <div className="form-error" role="alert">
      <p>{summary}</p>
      {elsewhere.map((d) => (
        <p key={d.field}>
          {d.field} {d.message}
        </p>
      ))}
    </div>
  );
}
