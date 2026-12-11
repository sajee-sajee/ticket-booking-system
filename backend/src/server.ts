import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { seedDatabase } from './db/seed.js';

const env = loadEnv();

await seedDatabase(env.databasePath);

const { app, close } = createApp({
  databasePath: env.databasePath,
  jwtSecret: env.jwtSecret,
  corsOrigin: env.corsOrigin,
});

const server = app.listen(env.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${env.port}`);
});

function shutdown() {
  server.close(() => {
    close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
