import { NODE_TYPES } from '../models/Node.js';
import { nonNegative, number, oneOf, text } from './rules.js';

export const nodeSchema = {
  name: { required: true, ...text },
  type: { required: true, ...oneOf(NODE_TYPES) },
  supply: { required: (body) => body.type === 'reservoir', ...nonNegative },
  demand: { required: (body) => body.type === 'zone', ...nonNegative },
  priority: { required: (body) => body.type === 'zone', ...oneOf([1, 2, 3]) },
  x: { required: true, ...number },
  y: { required: true, ...number },
};
