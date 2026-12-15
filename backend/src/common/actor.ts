import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Tables } from '../data/store.js';

export async function requireActor(tables: Tables, id?: string, admin = false) {
  const user = id ? await tables.users.get(id) : null;
  if (!user?.isActive) throw new UnauthorizedException('A valid demo user is required');
  if (admin && user.role !== 'ADMIN') throw new ForbiddenException('Administrator access required');
  return user;
}
