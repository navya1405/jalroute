import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import { fakeApi } from './fakeApi.js';

const hospital = { zoneId: 'h', name: 'Hospital', priority: 1, demand: 20 };
const risk = (targetType, targetId, targetName, demandLost) => ({
  targetType,
  targetId,
  targetName,
  demandLost,
  lostZones: demandLost ? [hospital] : [],
  reroutedZones: [],
});
const risks = [
  risk('node', 'r1', 'R1', 20),
  risk('pipe', 'p1', 'R1 - Hospital', 20),
  ...[3, 4, 5, 6].map((n) => risk('pipe', `x${n}`, `Extra ${n}`, 7 - n)),
  risk('pipe', 'p2', 'R1 - School', 0),
];

async function open(respond = {}) {
  const calls = fakeApi({ 'GET /api/network/risks': [200, { risks }], ...respond });
  const user = userEvent.setup();
  render(<App />);
  const panel = await screen.findByRole('region', { name: 'Weakest points' });
  return { calls, user, panel: within(panel) };
}

const button = (name) => screen.getByRole('button', { name });
const notice = () => screen.queryByText('Simulation: nothing has failed.');

describe('weakest points', () => {
  it('lists the top five that would cut off water', async () => {
    const { panel } = await open();
    const items = panel.getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(items[0].textContent).toContain('R1');
    expect(items[0].textContent).toContain('20 demand lost: Hospital');
    expect(panel.queryByText(/Extra 6/)).toBeNull();
  });

  it('selects the item and previews it as a simulation, not a failure', async () => {
    const { calls, user, panel } = await open();
    await user.click(panel.getByRole('button', { name: /^R1 20/ }));

    expect(notice()).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Node: R1' })).toBeTruthy();
    const zone = button('zone Hospital, simulation: would lose water');
    expect(zone.textContent).toContain('Would lose water');
    expect(zone.getAttribute('class')).toContain('sim-lost');
    expect(zone.getAttribute('class')).not.toContain('failed');
    expect(button('reservoir R1, simulation: simulated').textContent).not.toContain('Failed');
    // Nothing was sent: looking is not reporting.
    expect(calls.every((call) => call.key.startsWith('GET'))).toBe(true);
    expect(screen.getByText('No open incidents.')).toBeTruthy();

    await user.click(button('Exit simulation'));
    expect(notice()).toBeNull();
    expect(screen.queryByText('Would lose water')).toBeNull();
  });

  it('works by keyboard, marks a pipe, and ends on another selection', async () => {
    const { user, panel } = await open();
    panel.getByRole('button', { name: /^Pipe R1 - Hospital/ }).focus();
    await user.keyboard('{Enter}');
    expect(button(/^Pipe R1 - Hospital.*simulation/).textContent).toContain('Simulated');

    await user.click(button(/^zone School/));
    expect(notice()).toBeNull();
  });

  it('refreshes after a change', async () => {
    let current = risks;
    const { calls, user, panel } = await open({
      'GET /api/network/risks': () => [200, { risks: current }],
      'DELETE /api/pipes/p1': [204, null],
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(panel.getByRole('button', { name: /^Pipe R1 - Hospital/ }));
    current = [risk('node', 'r1', 'R1', 99)];
    await user.click(button('Delete'));

    expect(await panel.findByText('99 demand lost: Hospital')).toBeTruthy();
    expect(panel.getAllByRole('listitem')).toHaveLength(1);
    // The simulated pipe is no longer a weak point, so the preview has gone.
    expect(notice()).toBeNull();
    expect(calls.filter((c) => c.key === 'GET /api/network/risks')).toHaveLength(2);
  });
});
