import * as networkService from '../services/networkService.js';
import * as riskService from '../services/riskService.js';

export async function risks(req, res) {
  res.json(await riskService.getRisks());
}

export async function status(req, res) {
  res.json(await networkService.getStatus());
}
