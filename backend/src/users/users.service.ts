import { publicUser } from '../auth/auth.js';
import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { requireActor } from '../common/actor.js';
import { Clock } from '../common/clock.js';
import { fieldError } from '../common/errors.js';
import { paginate } from '../common/query.dto.js';
import type { PageQuery } from '../common/query.dto.js';
import { Store } from '../data/store.js';
import type { Tables } from '../data/store.js';
import type { CreateUserDto, UpdateUserDto } from './user.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly store: Store, private readonly clock: Clock) {}

  async list(actor: string | undefined, query: PageQuery) {
    await requireActor(this.store.tables, actor, true);
    const users = await this.store.tables.users.list();
    return paginate(users.map(publicUser).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)), query);
  }

  async get(actor: string | undefined, id: string) {
    await requireActor(this.store.tables, actor, true);
    return publicUser(await this.find(this.store.tables, id));
  }

  create(actor: string | undefined, dto: CreateUserDto) {
    return this.store.write(async tables => {
      await requireActor(tables, actor, true);
      const email = dto.email.toLowerCase();
      await this.checkEmail(tables, email);
      return publicUser(await tables.users.create({
        id: randomUUID(), name: dto.name, email, passwordHash: null, role: 'USER', isActive: true, createdAt: this.clock.now(),
      }));
    });
  }

  update(actor: string | undefined, id: string, dto: UpdateUserDto) {
    return this.store.write(async tables => {
      await requireActor(tables, actor, true);
      const user = await this.find(tables, id);
      const email = dto.email?.toLowerCase() ?? user.email;
      await this.checkEmail(tables, email, id);
      return publicUser(await tables.users.update({ ...user, email, name: dto.name ?? user.name }));
    });
  }

  remove(actor: string | undefined, id: string) {
    return this.store.write(async tables => {
      await requireActor(tables, actor, true);
      const user = await this.find(tables, id);
      if (user.role === 'ADMIN') throw fieldError('id', 'An administrator cannot be deactivated through this endpoint');
      await tables.users.update({ ...user, isActive: false });
    });
  }

  private async checkEmail(tables: Tables, email: string, id?: string) {
    const users = await tables.users.list();
    if (users.some(user => user.id !== id && user.email === email)) throw new ConflictException('Email already exists');
  }

  private async find(tables: Tables, id: string) {
    const user = await tables.users.get(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
