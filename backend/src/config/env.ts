import 'dotenv/config';

export interface EnvConfig {
  port: number;
  jwtSecret: string;
  databasePath: string;
  corsOrigin: string;
}

export function loadEnv(): EnvConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'dev-only-jwt-secret-change-in-production',
    databasePath: process.env.DATABASE_PATH ?? './data/events.db',
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}
