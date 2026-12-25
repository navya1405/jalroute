// Small pure helpers shared by the components.

export const namesById = (nodes) => new Map(nodes.map((node) => [node._id, node.name]));

// Lists load separately, so a pipe can briefly name a node that has not arrived.
export const nodeName = (names, id) => names.get(id) ?? 'Unknown node';

export const pipeName = (pipe, names) =>
  `${nodeName(names, pipe.from)} - ${nodeName(names, pipe.to)}`;

export const routeText = (nodeNames) => nodeNames.join(' → ');

// Generous estimates for 14px text, and a gap wider than half the highlighted line.
const CHARACTER_WIDTH = 8;
const TEXT_HEIGHT = 16;
const LABEL_GAP = 9;

/**
 * Where to centre a label beside a pipe so that no part of its box touches the line.
 * side 1 is above the pipe (right of a vertical one), side -1 is opposite.
 */
export function labelPosition(from, to, text, side = 1) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  // The normal is the direction at right angles to the pipe.
  let nx = -dy / length;
  let ny = dx / length;
  if (ny > 0 || (ny === 0 && nx < 0)) {
    nx = -nx;
    ny = -ny;
  }
  // How far the box reaches towards the line depends on the pipe's angle.
  const reach =
    Math.abs(nx) * ((text.length * CHARACTER_WIDTH) / 2) +
    Math.abs(ny) * (TEXT_HEIGHT / 2);
  const offset = side * (reach + LABEL_GAP);
  return { x: (from.x + to.x) / 2 + nx * offset, y: (from.y + to.y) / 2 + ny * offset };
}

const PADDING = 70;
// Wider at the sides, where the label of a vertical pipe at the edge has to fit.
const SIDE_PADDING = 150;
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
    spanX ? (WIDEST - 2 * SIDE_PADDING) / spanX : Infinity,
    spanY ? (TALLEST - 2 * PADDING) / spanY : Infinity,
  );
  const scale = Number.isFinite(fit) ? fit : 1;

  const width = Math.max(spanX * scale + 2 * SIDE_PADDING, 560);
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
