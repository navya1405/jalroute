// Small pure helpers shared by the components.

export const namesById = (nodes) => new Map(nodes.map((node) => [node._id, node.name]));

export const pipeName = (pipe, names) => `${names.get(pipe.from)} - ${names.get(pipe.to)}`;

export const routeText = (nodeNames) => nodeNames.join(' → ');

const PADDING = 70;
const WIDEST = 800;
const TALLEST = 600;

/** Scales any x, y values into a drawing of readable size, keeping their proportions. */
export function mapLayout(nodes) {
  const xs = nodes.map((node) => node.x);
  const ys = nodes.map((node) => node.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const spanX = Math.max(...xs) - left;
  const spanY = Math.max(...ys) - top;

  // A single point, or a straight line of points, has no span in one direction.
  const fit = Math.min(
    spanX ? (WIDEST - 2 * PADDING) / spanX : Infinity,
    spanY ? (TALLEST - 2 * PADDING) / spanY : Infinity,
  );
  const scale = Number.isFinite(fit) ? fit : 1;

  const width = Math.max(spanX * scale + 2 * PADDING, 560);
  const height = Math.max(spanY * scale + 2 * PADDING, 320);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;

  const points = new Map(
    nodes.map((node) => [
      node._id,
      { x: offsetX + (node.x - left) * scale, y: offsetY + (node.y - top) * scale },
    ]),
  );
  return { width, height, points };
}

// An empty input is left out, so the server answers "is required" instead of reading 0.
const toNumber = (value) => (value === '' ? undefined : Number(value));

/** PUT replaces the record, so every field is sent, hidden ones with their defaults. */
export function nodeBody(values) {
  const isZone = values.type === 'zone';
  return {
    name: values.name,
    type: values.type,
    supply: values.type === 'reservoir' ? toNumber(values.supply) : 0,
    demand: isZone ? toNumber(values.demand) : 0,
    priority: isZone ? Number(values.priority) : 3,
    x: toNumber(values.x),
    y: toNumber(values.y),
  };
}

export function pipeBody(values) {
  return {
    from: values.from || undefined,
    to: values.to || undefined,
    capacity: toNumber(values.capacity),
    lengthKm: toNumber(values.lengthKm),
  };
}
