import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import { createApp } from '../../src/app.js';

export interface TestContext {
  app: Express;
  dbPath: string;
  cleanup: () => void;
}

export function createTestContext(): TestContext {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tbs-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const { app, close } = createApp({
    databasePath: dbPath,
    jwtSecret: 'test-jwt-secret-key-for-vitest',
  });

  return {
    app,
    dbPath,
    cleanup: () => {
      close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}
