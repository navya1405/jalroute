import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connectDb } from '../../src/db.js';

let server;

// A replica set of one, because transactions do not work on a standalone server.
export async function startDb() {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDb(server.getUri());
  // Wait for unique indexes before any test relies on them.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export async function clearDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function stopDb() {
  await mongoose.disconnect();
  await server?.stop();
}
