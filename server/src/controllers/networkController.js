import * as networkService from '../services/networkService.js';

export async function status(req, res) {
  res.json(await networkService.getStatus());
}
