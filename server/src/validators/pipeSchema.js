import { isObjectId } from '../utils/isObjectId.js';
import { positive } from './rules.js';

const nodeId = { check: isObjectId, message: 'must be a valid node id' };

export const pipeSchema = {
  from: { required: true, ...nodeId },
  to: { required: true, ...nodeId },
  capacity: { required: true, ...positive },
  lengthKm: { required: true, ...positive },
};
