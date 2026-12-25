export function Header({ data }) {
  const served = data?.zones.filter((zone) => zone.status === 'served').length;
  const open = data?.incidents.filter((incident) => incident.status === 'open').length;

  const counts = [
    ['Served zones', served],
    ['Unserved zones', data && data.zones.length - served],
    ['Open incidents', open],
  ];

  return (
    <header className="header">
      <h1>JalRoute</h1>
      <dl className="counts">
        {counts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? '–'}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
