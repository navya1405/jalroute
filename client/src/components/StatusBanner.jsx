export function statusText(zones) {
  const total = zones.length;
  const dry = zones.filter((zone) => zone.status !== 'served').length;
  if (!total) return 'No zones yet';
  if (total === 1) return dry ? 'The only zone has no water' : 'The only zone has water';
  if (!dry) return `All ${total} zones have water`;
  return `${dry} of ${total} zones ${dry === 1 ? 'has' : 'have'} no water`;
}

/** The live state in one sentence. Simulations never change it. */
export function StatusBanner({ zones }) {
  const dry = zones.some((zone) => zone.status !== 'served');

  return (
    <p className={dry ? 'banner banner-dry' : 'banner'} role="status">
      <span aria-hidden="true">{dry ? '!' : '✓'}</span>
      {statusText(zones)}
    </p>
  );
}
