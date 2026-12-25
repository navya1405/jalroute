// The read-only values of the selected node or pipe.

function nodeFacts(node, zone) {
  const facts = [['Type', node.type]];
  if (node.type === 'reservoir') facts.push(['Supply', node.supply]);
  if (node.type === 'zone') {
    facts.push(['Demand', node.demand], ['Priority', node.priority]);
    if (zone) {
      facts.push(['Water', zone.status === 'served' ? 'Served' : `Unserved: ${zone.reason}`]);
    }
  }
  facts.push(['Position', `${node.x}, ${node.y}`]);
  return facts;
}

const pipeFacts = (pipe) => [
  ['Capacity', pipe.capacity],
  ['Length', `${pipe.lengthKm} km`],
];

export function ItemFacts({ type, item, zone }) {
  const facts = type === 'node' ? nodeFacts(item, zone) : pipeFacts(item);
  facts.push(['State', item.status === 'failed' ? 'Failed' : 'Active']);

  return (
    <dl className="facts">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
