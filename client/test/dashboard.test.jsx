import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import { fakeApi, nodes } from './fakeApi.js';

async function open(respond) {
  const calls = fakeApi(respond);
  const user = userEvent.setup();
  render(<App />);
  await screen.findByRole('heading', { name: 'Network' });
  return { calls, user };
}

const button = (name) => screen.getByRole('button', { name });
const count = (label) => screen.getByText(label).nextSibling.textContent;
const sent = (calls, key) => calls.filter((call) => call.key === key);
const impact = {
  unaffected: [],
  rerouted: [],
  alreadyWithoutWater: [],
  gainedWater: [],
  lostWater: [
    {
      zoneId: 'h',
      name: 'Hospital',
      before: { status: 'served', route: { nodeNames: ['R1', 'Hospital'] }, distanceKm: 1 },
      after: { status: 'unserved', route: null, distanceKm: null, reason: 'No path' },
    },
  ],
};

describe('dashboard', () => {
  it('shows loading, then counts and the zone table', async () => {
    fakeApi();
    render(<App />);
    expect(screen.getByRole('status').textContent).toMatch(/Loading/);
    await screen.findByRole('table');
    expect(count('Served zones')).toBe('1');
    expect(count('Unserved zones')).toBe('1');
    expect(count('Open incidents')).toBe('0');
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0].textContent).toContain('R1 → Hospital');
    expect(rows[1].textContent).toContain('No active path');
  });

  it('offers Retry when the server is unreachable', async () => {
    let down = true;
    // Vite's proxy answers like this: an error status with no JSON error.
    fakeApi({ 'GET /api/nodes': () => (down ? [502, null] : [200, nodes]) });
    render(<App />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/Cannot reach/);

    down = false;
    await userEvent.click(button('Retry'));
    await screen.findByRole('table');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('labels failed pipes in words and highlights a zone’s route', async () => {
    const { user } = await open();
    const failed = button(/^Pipe R1 - School.*failed/);
    expect(within(failed).getByText('Failed')).toBeTruthy();

    await user.click(button(/^zone Hospital/));
    expect(button(/^Pipe R1 - Hospital.*highlighted route/)).toBeTruthy();
  });

  it('selects with the keyboard', async () => {
    const { user } = await open();
    button(/^zone School/).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Node: School' })).toBeTruthy();
  });

  it('needs a description, then shows the impact and reloads', async () => {
    const incident = { _id: 'i1', targetName: 'Hospital', description: 'leak', impact };
    const { calls, user } = await open({ 'POST /api/incidents': [201, incident] });
    await user.click(button(/^zone Hospital/));
    await user.click(button('Report failure'));
    await user.click(button('Send report'));
    expect(screen.getByText('Description is required')).toBeTruthy();
    expect(sent(calls, 'POST /api/incidents')).toHaveLength(0);

    await user.type(screen.getByLabelText('Description'), 'leak');
    await user.click(button('Send report'));
    expect(await screen.findByRole('heading', { name: 'Lost water (1)' })).toBeTruthy();
    expect(screen.getByText('Before: R1 → Hospital (1 km)')).toBeTruthy();
    expect(sent(calls, 'POST /api/incidents')[0].body).toEqual({
      targetType: 'node',
      targetId: 'h',
      description: 'leak',
    });
    expect(sent(calls, 'GET /api/nodes')).toHaveLength(2);
  });

  it('shows only the fields for the type, with server messages beside them', async () => {
    const error = {
      code: 'VALIDATION_ERROR',
      message: 'The request is not valid',
      details: [{ field: 'x', message: 'is required' }],
    };
    const { user } = await open({ 'POST /api/nodes': [400, { error }] });
    await user.click(button('Add node'));
    expect(screen.queryByLabelText('Demand')).toBeNull();
    expect(screen.queryByLabelText('Supply')).toBeNull();
    await user.selectOptions(screen.getByLabelText('Type'), 'zone');
    expect(screen.getByLabelText('Demand')).toBeTruthy();
    expect(screen.queryByLabelText('Supply')).toBeNull();

    await user.click(button('Save node'));
    const input = screen.getByLabelText('X position');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const message = document.getElementById(input.getAttribute('aria-describedby'));
    expect(message.textContent).toBe('X position is required');
  });

  it('sends every field when editing', async () => {
    const { calls, user } = await open({ 'PUT /api/nodes/h': [200, nodes[1]] });
    await user.click(button(/^zone Hospital/));
    await user.click(button('Edit'));
    await user.clear(screen.getByLabelText('Demand'));
    await user.type(screen.getByLabelText('Demand'), '25');
    await user.click(button('Save node'));
    expect(sent(calls, 'PUT /api/nodes/h')[0].body).toEqual({
      name: 'Hospital',
      type: 'zone',
      supply: 0,
      demand: 25,
      priority: 1,
      x: 200,
      y: 0,
    });
  });

  it('asks before deleting and shows a refusal', async () => {
    const error = { code: 'CONFLICT', message: 'Delete the pipes first', details: [] };
    const { calls, user } = await open({ 'DELETE /api/nodes/h': [409, { error }] });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await user.click(button(/^zone Hospital/));
    await user.click(button('Delete'));
    expect(sent(calls, 'DELETE /api/nodes/h')).toHaveLength(0);

    confirm.mockReturnValue(true);
    await user.click(button('Delete'));
    expect((await screen.findByRole('alert')).textContent).toBe('Delete the pipes first');
    expect(sent(calls, 'GET /api/nodes')).toHaveLength(2);
  });

  it('disables buttons while a request is running', async () => {
    let finish;
    const pending = new Promise((done) => {
      finish = done;
    });
    const { calls, user } = await open({ 'DELETE /api/pipes/p1': () => pending });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(button(/^Pipe R1 - Hospital/));
    await user.click(button('Delete'));
    expect(button('Delete').disabled).toBe(true);
    expect(button('Edit').disabled).toBe(true);

    finish([204, null]);
    await vi.waitFor(() => expect(sent(calls, 'GET /api/pipes')).toHaveLength(2));
  });
});
