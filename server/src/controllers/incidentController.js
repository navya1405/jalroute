import * as incidentService from '../services/incidentService.js';

export async function list(req, res) {
  res.json(await incidentService.listIncidents(req.query.status));
}

export async function get(req, res) {
  res.json(await incidentService.getIncident(req.params.id));
}

export async function create(req, res) {
  res.status(201).json(await incidentService.createIncident(req.body));
}

export async function resolve(req, res) {
  res.json(await incidentService.resolveIncident(req.params.id));
}
