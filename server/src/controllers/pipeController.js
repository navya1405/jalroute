import * as pipeService from '../services/pipeService.js';

export async function list(req, res) {
  res.json(await pipeService.listPipes());
}

export async function create(req, res) {
  res.status(201).json(await pipeService.createPipe(req.body));
}

export async function update(req, res) {
  res.json(await pipeService.updatePipe(req.params.id, req.body));
}

export async function remove(req, res) {
  await pipeService.deletePipe(req.params.id);
  res.status(204).end();
}
