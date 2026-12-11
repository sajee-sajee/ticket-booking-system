import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/test-app.js';

describe('Auth API', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('creates a user account, returns a JWT, and hides the password hash', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Maya Lin',
        email: 'maya@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Maya Lin',
        email: 'maya@example.com',
        role: 'user',
      });
      expect(res.body.user.id).toBeDefined();
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('ignores any client-supplied role and defaults to standard user', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'password123',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects duplicate emails case-insensitively with 409', async () => {
      await request(ctx.app).post('/api/auth/register').send({
        name: 'Maya Lin',
        email: 'maya@example.com',
        password: 'password123',
      });

      const duplicate = await request(ctx.app).post('/api/auth/register').send({
        name: 'Maya Two',
        email: '  MAYA@example.com ',
        password: 'password456',
      });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/already/i);
    });

    it('validates required fields and password length', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(ctx.app).post('/api/auth/register').send({
        name: 'Alex Rivera',
        email: 'alex@example.com',
        password: 'secret-password',
      });
    });

    it('logs in a registered user and returns a valid JWT', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'ALEX@example.com',
        password: 'secret-password',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Alex Rivera',
        email: 'alex@example.com',
        role: 'user',
      });
    });

    it('rejects incorrect passwords with 401', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'alex@example.com',
        password: 'wrong-password',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects unregistered emails with 401', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'secret-password',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the current user profile when authenticated', async () => {
      const registerRes = await request(ctx.app).post('/api/auth/register').send({
        name: 'Samira Patel',
        email: 'samira@example.com',
        password: 'password123',
      });

      const res = await request(ctx.app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        name: 'Samira Patel',
        email: 'samira@example.com',
        role: 'user',
      });
    });

    it('returns 401 when missing or invalid Bearer token', async () => {
      const noHeader = await request(ctx.app).get('/api/auth/me');
      expect(noHeader.status).toBe(401);

      const badToken = await request(ctx.app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not.a.real.token');
      expect(badToken.status).toBe(401);
    });
  });
});
