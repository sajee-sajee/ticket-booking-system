import cors from 'cors';
import express, { type Express } from 'express';
import { openDatabase } from './db/connection.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { errorHandler } from './middleware/error-handler.js';
import { EventRepository } from './repositories/event-repository.js';
import { UserRepository } from './repositories/user-repository.js';
import { createAuthRouter } from './routes/auth-routes.js';
import { createEventRouter } from './routes/event-routes.js';
import { AuthService } from './services/auth-service.js';
import { EventService } from './services/event-service.js';

export interface AppConfig {
  databasePath: string;
  jwtSecret: string;
  corsOrigin?: string;
}

export interface AppInstance {
  app: Express;
  close: () => void;
}

export function createApp(config: AppConfig): AppInstance {
  const db = openDatabase(config.databasePath);

  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  const authService = new AuthService(userRepo, config.jwtSecret);
  const eventService = new EventService(eventRepo);
  const { authenticate, requireRole } = createAuthMiddleware(authService);

  const app = express();
  app.use(
    cors({
      origin: config.corsOrigin ?? true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService, authenticate));
  app.use('/api/events', createEventRouter(eventService, authenticate, requireRole('admin')));
  app.use(errorHandler);

  return {
    app,
    close: () => db.close(),
  };
}
