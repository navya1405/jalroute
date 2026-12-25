import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NetworkMap } from '../src/components/NetworkMap.jsx';
import { statusText } from '../src/components/StatusBanner.jsx';
import { nodes, pipes, zones } from './fakeApi.js';

const zonesWith = (...statuses) => statuses.map((status) => ({ status }));

describe('status banner', () => {
  it.each([
    [[], 'No zones yet'],
    [['served', 'served', 'served', 'served'], 'All 4 zones have water'],
    [['unserved', 'served', 'served', 'served'], '1 of 4 zones has no water'],
    [['unserved', 'unserved', 'served'], '2 of 3 zones have no water'],
    [['served'], 'The only zone has water'],
    [['unserved'], 'The only zone has no water'],
  ])('describes %j', (statuses, text) => {
    expect(statusText(zonesWith(...statuses))).toBe(text);
  });
});

describe('water flow', () => {
  const flowLine = (pipe) => {
    const { container } = render(
      <NetworkMap
        nodes={nodes}
        pipes={[pipe]}
        zones={zones}
        selection={{ type: 'node', id: 'h' }}
        onSelect={() => {}}
      />,
    );
    const line = container.querySelector('.flow');
    return { from: Number(line.getAttribute('x1')), to: Number(line.getAttribute('x2')) };
  };

  // R1 is left of Hospital, so water moves left to right however the pipe was entered.
  it.each([
    ['from the reservoir', pipes[0]],
    ['from the zone', { ...pipes[0], from: 'h', to: 'r1' }],
  ])('runs from reservoir to zone for a pipe drawn %s', (_, pipe) => {
    const { from, to } = flowLine(pipe);
    expect(from).toBeLessThan(to);
  });

  it('is shown only on the selected route', () => {
    const { container } = render(
      <NetworkMap
        nodes={nodes}
        pipes={pipes}
        zones={zones}
        selection={null}
        onSelect={() => {}}
      />,
    );
    expect(container.querySelector('.flow')).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Pipe/ })).toHaveLength(2);
  });
});
