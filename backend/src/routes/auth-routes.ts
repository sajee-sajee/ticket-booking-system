import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import type { AuthService } from '../services/auth-service.js';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function createAuthRouter(
  authService: AuthService,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      const payload = registerSchema.parse(req.body);
      const result = await authService.register(payload);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const payload = loginSchema.parse(req.body);
      const result = await authService.login(payload);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', authenticate, (req, res, next) => {
    try {
      const user = authService.getProfile(req.user!.sub);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
