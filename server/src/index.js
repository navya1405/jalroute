import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { connectDb } from './db.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const { MONGODB_URI, PORT = 5001 } = process.env;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.');
  process.exit(1);
}

try {
  await connectDb(MONGODB_URI);
} catch (error) {
  // The message can contain parts of the connection string, so only the error type is printed.
  console.error(`Could not connect to MongoDB (${error.name}).`);
  process.exit(1);
}

createApp().listen(PORT, (error) => {
  if (error) {
    console.error(`Could not listen on port ${PORT} (${error.code}).`);
    process.exit(1);
  }
  console.log(`JalRoute server listening on port ${PORT}`);
});
