const reservoir = (name, supply, x, y) => ({ name, type: 'reservoir', supply, x, y });
const junction = (name, x, y) => ({ name, type: 'junction', x, y });
const zone = (name, demand, priority, x, y) => ({ name, type: 'zone', demand, priority, x, y });

export const seedNodes = [
  reservoir('R1', 100, 100, 100),
  reservoir('R2', 60, 100, 350),
  junction('J1', 300, 100),
  junction('J2', 300, 350),
  zone('Hospital', 20, 1, 500, 50),
  zone('Colony A', 40, 3, 500, 170),
  zone('School', 10, 2, 500, 300),
  zone('Colony B', 50, 3, 500, 420),
];

// [from, to, capacity, lengthKm]
export const seedPipes = [
  ['R1', 'J1', 100, 2],
  ['R2', 'J2', 60, 2],
  ['J1', 'J2', 40, 3],
  ['J1', 'Hospital', 30, 1],
  ['J1', 'Colony A', 50, 2],
  ['J2', 'School', 20, 1],
  ['J2', 'Colony B', 50, 2],
];
