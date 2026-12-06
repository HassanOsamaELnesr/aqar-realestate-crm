import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import type { Role, User } from '../shared/models';
import type { Store } from '../store';
import { forbidden, unauthorized } from './errors';

declare module 'express-serve-static-core' {
  interface Request {
    user?: User;
  }
}

export interface TokenSigner {
  sign(user: User): string;
  verify(token: string): string | null;
}

export function createTokenSigner(secret: string, expiresIn: string): TokenSigner {
  return {
    sign: (user) =>
      jwt.sign({ role: user.role }, secret, {
        subject: user.id,
        expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
      }),
    verify: (token) => {
      try {
        const payload = jwt.verify(token, secret);
        return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
      } catch {
        return null;
      }
    },
  };
}

/** Requires `Authorization: Bearer <jwt>` and loads the (active) user onto `req.user`. */
export function requireAuth(store: Store, tokens: TokenSigner): RequestHandler {
  return async (req, _res, next) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) throw unauthorized();
    const userId = tokens.verify(token);
    if (!userId) throw unauthorized('Invalid or expired token', 'invalid_token');
    const user = await store.getUser(userId);
    if (!user) throw unauthorized('Invalid or expired token', 'invalid_token');
    if (!user.active) throw forbidden('This account has been deactivated', 'account_disabled');
    req.user = user;
    next();
  };
}

export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role)) throw forbidden(`Requires role: ${roles.join(' or ')}`);
    next();
  };
}

/** The authenticated user; only call behind requireAuth. */
export function me(req: { user?: User }): User {
  if (!req.user) throw unauthorized();
  return req.user;
}
