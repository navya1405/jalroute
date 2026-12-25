export function Loading() {
  return (
    <p className="state" role="status">
      Loading the network…
    </p>
  );
}

export function LoadError({ error, hasData, loading, onRetry }) {
  return (
    <div className="state state-error" role="alert">
      <p>
        {error.message}
        {hasData && ' Showing the last data loaded, which may be out of date.'}
      </p>
      <button type="button" onClick={onRetry} disabled={loading}>
        {loading ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  );
}
