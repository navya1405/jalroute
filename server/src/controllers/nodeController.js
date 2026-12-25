import * as nodeService from '../services/nodeService.js';

export async function list(req, res) {
  res.json(await nodeService.listNodes());
}

export async function create(req, res) {
  res.status(201).json(await nodeService.createNode(req.body));
}

export async function update(req, res) {
  res.json(await nodeService.updateNode(req.params.id, req.body));
}

export async function remove(req, res) {
  await nodeService.deleteNode(req.params.id);
  res.status(204).end();
}
