import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { NetworkMap } from '../src/components/NetworkMap.jsx';
import { ZoneTable } from '../src/components/ZoneTable.jsx';
import { labelPosition, mapLayout } from '../src/lib/network.js';
import { nodes, pipes, zones } from './fakeApi.js';

const draw = (props = {}) =>
  render(
    <NetworkMap
      nodes={nodes}
      pipes={pipes}
      zones={zones}
      selection={null}
      onSelect={() => {}}
      {...props}
    />,
  );
const item = (name) => screen.getByRole('button', { name });

describe('pipe labels', () => {
  const start = { x: 100, y: 100 };
  const ends = {
    horizontal: { x: 300, y: 100 },
    vertical: { x: 100, y: 300 },
    diagonal: { x: 300, y: 300 },
    shallow: { x: 300, y: 160 },
    backwards: { x: -50, y: 20 },
  };
  const text = '100 cap · 2 km';
  // Signed distance of a point from the pipe's line.
  const fromLine = (end, x, y) =>
    ((end.x - start.x) * (y - start.y) - (end.y - start.y) * (x - start.x)) /
    Math.hypot(end.x - start.x, end.y - start.y);

  it.each(Object.entries(ends))('keeps the whole box off a %s pipe', (_, end) => {
    const sides = [1, -1].map((side) => {
      const centre = labelPosition(start, end, text, side);
      const halfWidth = (text.length * 8) / 2;
      const distances = [-halfWidth, halfWidth].flatMap((dx) =>
        [-8, 8].map((dy) => fromLine(end, centre.x + dx, centre.y + dy)),
      );
      // The highlighted line is 9 wide, so it reaches 4.5 from its centre.
      expect(Math.min(...distances.map(Math.abs))).toBeGreaterThan(4.5);
      // Every corner on the same side means the line does not cross the box.
      expect(new Set(distances.map(Math.sign)).size).toBe(1);
      return Math.sign(distances[0]);
    });
    expect(sides[0]).toBe(-sides[1]);
  });

  it('stays inside the map beside a vertical pipe at either edge', () => {
    // A wide network and a vertical pipe on each outer edge.
    const corners = [
      { _id: 'a', x: 0, y: 0 },
      { _id: 'b', x: 0, y: 100 },
      { _id: 'c', x: 900, y: 0 },
      { _id: 'd', x: 900, y: 100 },
    ];
    const { width, points } = mapLayout(corners);
    const half = (text.length * 8) / 2;
    for (const [from, to] of [['a', 'b'], ['c', 'd']]) {
      for (const side of [1, -1]) {
        const { x } = labelPosition(points.get(from), points.get(to), text, side);
        expect(x - half).toBeGreaterThanOrEqual(0);
        expect(x + half).toBeLessThanOrEqual(width);
      }
    }
  });
});

describe('zones without water', () => {
  it('marks them with a slash and explains it in the legend', () => {
    const { container } = draw();
    const school = item('zone School, no water');
    expect(school.getAttribute('class')).toContain('dry');
    expect(school.querySelector('.slash')).not.toBeNull();
    expect(item('zone Hospital').querySelector('.slash')).toBeNull();
    expect(container.querySelector('.legend').textContent).toContain('no water');
  });

  it('keeps a failed zone distinct', () => {
    draw({ nodes: nodes.map((n) => (n._id === 's' ? { ...n, status: 'failed' } : n)) });
    const school = item('zone School, failed, no water');
    expect(school.getAttribute('class')).not.toContain('dry');
    expect(school.querySelector('.slash')).toBeNull();
    expect(school.textContent).toContain('Failed');
  });
});

describe('a pipe to a node that is not loaded', () => {
  it('is skipped without crashing the map', () => {
    draw({
      pipes: [...pipes, { _id: 'p3', from: 'r1', to: 'new', capacity: 5, lengthKm: 1 }],
    });
    expect(screen.getAllByRole('button', { name: /^Pipe/ })).toHaveLength(2);
  });
});

describe('sideways scrolling', () => {
  const sizes = (scrollWidth, clientWidth) => {
    for (const [key, value] of Object.entries({ scrollWidth, clientWidth })) {
      // jsdom does no layout, so the widths are supplied by the test.
      Object.defineProperty(HTMLElement.prototype, key, {
        configurable: true,
        get: () => value,
      });
    }
  };
  afterEach(() => {
    delete HTMLElement.prototype.scrollWidth;
    delete HTMLElement.prototype.clientWidth;
  });

  it('shows a hint for the map and table when they overflow', () => {
    sizes(700, 340);
    draw();
    render(<ZoneTable zones={zones} nodes={nodes} onSelect={() => {}} />);
    expect(screen.getByText('Scroll sideways to see the whole map.')).toBeTruthy();
    expect(screen.getByText('Scroll sideways to see the whole table.')).toBeTruthy();
  });

  it('shows no hint when everything fits', () => {
    sizes(700, 700);
    draw();
    render(<ZoneTable zones={zones} nodes={nodes} onSelect={() => {}} />);
    expect(screen.queryByText(/Scroll sideways/)).toBeNull();
  });
});

describe('zone names', () => {
  it('are in the cell that does not wrap', () => {
    render(<ZoneTable zones={zones} nodes={nodes} onSelect={() => {}} />);
    const cell = screen.getByRole('button', { name: 'Hospital' }).closest('th');
    expect(cell.className).toBe('zone-name');
  });
});
