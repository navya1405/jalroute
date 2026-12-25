// Every call to the server is made here.

const UNREACHABLE = 'Cannot reach the JalRoute server.';

export class ApiError extends Error {
  constructor(message, details = []) {
    super(message);
    this.details = details;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new ApiError(UNREACHABLE);
  }
  if (response.status === 204) return null;

  // When the server is down, Vite's proxy answers with an error that is not JSON.
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (!data?.error) throw new ApiError(UNREACHABLE);
    throw new ApiError(data.error.message, data.error.details);
  }
  if (data === null) throw new ApiError(UNREACHABLE);
  return data;
}

export async function loadDashboard() {
  const [nodes, pipes, status, incidents, weakest] = await Promise.all([
    request('/nodes'),
    request('/pipes'),
    request('/network/status'),
    request('/incidents'),
    request('/network/risks'),
  ]);
  return { nodes, pipes, zones: status.zones, incidents, risks: weakest.risks };
}

export const createNode = (body) => request('/nodes', { method: 'POST', body });
export const updateNode = (id, body) => request(`/nodes/${id}`, { method: 'PUT', body });
export const deleteNode = (id) => request(`/nodes/${id}`, { method: 'DELETE' });

export const createPipe = (body) => request('/pipes', { method: 'POST', body });
export const updatePipe = (id, body) => request(`/pipes/${id}`, { method: 'PUT', body });
export const deletePipe = (id) => request(`/pipes/${id}`, { method: 'DELETE' });

export const reportFailure = (body) => request('/incidents', { method: 'POST', body });
export const resolveIncident = (id) =>
  request(`/incidents/${id}/resolve`, { method: 'PATCH' });
