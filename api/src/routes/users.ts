import { Router } from 'express';
import type { User } from '../shared/models';
import { conflict, notFound } from '../middleware/errors';
import { requireRole } from '../middleware/auth';
import { inviteSchema, userPatchSchema } from '../schemas';
import { requirePhone } from '../services/leads';
import { newId, nowIso } from '../util';
import type { Deps } from './deps';

export function userRoutes({ store, auth }: Deps): Router {
  const r = Router();
  r.use(auth);

  r.get('/', async (_req, res) => {
    res.json(await store.listUsers());
  });

  r.post('/', requireRole('admin'), async (req, res) => {
    const input = inviteSchema.parse(req.body);
    const phone = requirePhone(input.phone);
    if (await store.findUserByEmail(input.email))
      throw conflict('A team member with this email already exists', 'email_taken');
    const user: User = {
      id: newId('u'),
      name: input.name,
      nameAr: input.nameAr ?? '',
      email: input.email,
      phone,
      role: input.role,
      avatarHue: Math.floor(Math.random() * 360),
      title: input.title,
      active: true,
      joinedAt: nowIso(),
    };
    res.status(201).json(await store.createUser(user, null));
  });

  r.patch('/:id', requireRole('admin'), async (req, res) => {
    const patch = userPatchSchema.parse(req.body);
    const target = await store.getUser(req.params['id'] as string);
    if (!target) throw notFound('User');
    const losesAdmin =
      target.role === 'admin' && target.active && (patch.active === false || (patch.role && patch.role !== 'admin'));
    if (losesAdmin) {
      const admins = (await store.listUsers()).filter((u) => u.role === 'admin' && u.active);
      if (admins.length <= 1) throw conflict('The brokerage needs at least one active admin', 'last_admin');
    }
    res.json(await store.updateUser(target.id, patch));
  });

  return r;
}
