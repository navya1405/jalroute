import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDb } from './db.js';
import { seed, SeedRefused } from './services/seedService.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const { MONGODB_URI } = process.env;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.');
  process.exit(1);
}

try {
  await connectDb(MONGODB_URI);
  await seed({ reset: process.argv.includes('--reset') });
  console.log('Sample network loaded.');
} catch (error) {
  // Other messages can contain parts of the connection string, so only the type is printed.
  console.error(error instanceof SeedRefused ? error.message : `Seeding failed (${error.name}).`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
