import bcrypt from 'bcryptjs';
import { Router } from 'express';
import type { Session, User } from '../shared/models';
import { conflict, forbidden, unauthorized } from '../middleware/errors';
import { me, requireAuth } from '../middleware/auth';
import { loginSchema, registerSchema } from '../schemas';
import { BCRYPT_ROUNDS } from '../store';
import { newId, nowIso } from '../util';
import type { Deps } from './deps';

// Constant-time-ish failure path when the email is unknown.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 4);

export function authRoutes({ store, tokens, authLimiter }: Deps): Router {
  const r = Router();
  const session = (user: User): Session => ({ token: tokens.sign(user), user });

  r.post('/login', authLimiter, async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await store.findUserByEmail(email);
    const hash = user ? await store.getPasswordHash(user.id) : null;
    const ok = await bcrypt.compare(password, hash ?? DUMMY_HASH);
    if (!user || !hash || !ok) throw unauthorized('Invalid email or password', 'invalid_credentials');
    if (!user.active) throw forbidden('This account has been deactivated', 'account_disabled');
    res.json(session(user));
  });

  r.post('/register', authLimiter, async (req, res) => {
    const input = registerSchema.parse(req.body);
    if (await store.findUserByEmail(input.email))
      throw conflict('An account with this email already exists', 'email_taken');
    const user: User = {
      id: newId('u'),
      name: input.name,
      nameAr: input.name,
      email: input.email,
      phone: '',
      role: 'admin',
      avatarHue: Math.floor(Math.random() * 360),
      title: 'Founder & broker',
      active: true,
      joinedAt: nowIso(),
    };
    const created = await store.createUser(user, await bcrypt.hash(input.password, BCRYPT_ROUNDS));
    await store.updateBrokerage({ name: input.brokerageName, onboarded: false });
    res.status(201).json(session(created));
  });

  r.get('/me', requireAuth(store, tokens), (req, res) => {
    res.json(me(req));
  });

  return r;
}
