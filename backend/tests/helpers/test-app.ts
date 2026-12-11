import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../../src/app.js';

export interface TestContext {
  app: Express;
  dbPath: string;
  cleanup: () => void;
  createAuthenticatedUser: (opts?: {
    name?: string;
    email?: string;
    password?: string;
    role?: 'user' | 'admin';
  }) => Promise<{ token: string; userId: number; email: string }>;
}

export function createTestContext(): TestContext {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tbs-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const { app, close } = createApp({
    databasePath: dbPath,
    jwtSecret: 'test-jwt-secret-key-for-vitest',
  });

  async function createAuthenticatedUser(opts?: {
    name?: string;
    email?: string;
    password?: string;
    role?: 'user' | 'admin';
  }) {
    const email = opts?.email ?? `user-${Date.now()}-${Math.random()}@example.com`;
    const password = opts?.password ?? 'password123';
    const name = opts?.name ?? 'Test User';

    const registerRes = await request(app).post('/api/auth/register').send({
      name,
      email,
      password,
    });

    if (opts?.role === 'admin') {
      const db = new Database(dbPath);
      db.prepare(`UPDATE users SET role = 'admin' WHERE id = ?`).run(registerRes.body.user.id);
      db.close();

      const loginRes = await request(app).post('/api/auth/login').send({ email, password });
      return {
        token: loginRes.body.token as string,
        userId: loginRes.body.user.id as number,
        email,
      };
    }

    return {
      token: registerRes.body.token as string,
      userId: registerRes.body.user.id as number,
      email,
    };
  }

  return {
    app,
    dbPath,
    cleanup: () => {
      close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
    createAuthenticatedUser,
  };
}

export function futureIso(daysFromNow: number): string {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

export function pastIso(daysAgo: number): string {
  const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return date.toISOString();
}
