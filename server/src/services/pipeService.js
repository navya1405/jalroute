import { Node } from '../models/Node.js';
import { pairKey, Pipe } from '../models/Pipe.js';
import { AppError } from '../utils/AppError.js';
import { assertNoOpenIncident } from './incidentService.js';

const DUPLICATE = 'A pipe already connects these two nodes';

async function findPipe(id) {
  const pipe = await Pipe.findById(id);
  if (!pipe) throw AppError.notFound('Pipe not found');
  return pipe;
}

async function checkEnds({ from, to }, pipeId) {
  if (from.toLowerCase() === to.toLowerCase()) {
    throw AppError.validation([{ field: 'to', message: 'must differ from "from"' }]);
  }

  const missing = [];
  for (const [field, id] of Object.entries({ from, to })) {
    if (!(await Node.exists({ _id: id }))) missing.push({ field, message: 'node does not exist' });
  }
  if (missing.length) throw AppError.validation(missing);

  const key = pairKey(from.toLowerCase(), to.toLowerCase());
  if (await Pipe.exists({ pairKey: key, _id: { $ne: pipeId } })) {
    throw AppError.conflict(DUPLICATE);
  }
}

// The unique index catches a duplicate created between the check above and the save.
async function save(pipe) {
  try {
    return await pipe.save();
  } catch (error) {
    if (error.code === 11000) throw AppError.conflict(DUPLICATE);
    throw error;
  }
}

export function listPipes() {
  return Pipe.find().sort({ _id: 1 });
}

export async function createPipe(data) {
  await checkEnds(data, null);
  return save(new Pipe(data));
}

export async function updatePipe(id, data) {
  const pipe = await findPipe(id);
  await checkEnds(data, pipe._id);
  pipe.set(data);
  return save(pipe);
}

export async function deletePipe(id) {
  const pipe = await findPipe(id);
  await assertNoOpenIncident('pipe', pipe._id);
  await pipe.deleteOne();
}
