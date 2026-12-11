import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error.js';
import type { AuthService } from '../services/auth-service.js';
import type { AuthTokenPayload, UserRole } from '../types/domain.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

export function createAuthMiddleware(authService: AuthService) {
  function authenticate(req: Request, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or malformed Authorization header');
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedError('Missing authentication token');
    }

    req.user = authService.verifyToken(token);
    next();
  }

  function requireRole(role: UserRole) {
    return (req: Request, _res: Response, next: NextFunction): void => {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      if (req.user.role !== role) {
        throw new ForbiddenError('Admin privileges are required for this action');
      }
      next();
    };
  }

  return { authenticate, requireRole };
}
