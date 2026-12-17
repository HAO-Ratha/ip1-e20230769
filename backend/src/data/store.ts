import { Injectable } from '@nestjs/common';
import type { OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Prisma } from '../generated/prisma/client.js';
import type { Booking, Room, User } from '../generated/prisma/client.js';
import { Clock } from '../common/clock.js';
import { fixtures } from './fixtures.js';

interface Table<T> {
  list(): Promise<T[]>;
  get(id: string): Promise<T | null>;
  create(data: T): Promise<T>;
  update(data: T): Promise<T>;
}

export interface Tables {
  users: Table<User> & { findByEmail(email: string): Promise<User | null> };
  rooms: Table<Room>;
  bookings: Table<Booking>;
}

function memoryTable<T extends { id: string }>(rows: T[]): Table<T> {
  const data = new Map(rows.map(row => [row.id, row]));
  return {
    list: async () => [...data.values()],
    get: async id => data.get(id) ?? null,
    create: async row => { data.set(row.id, row); return row; },
    update: async row => { data.set(row.id, row); return row; },
  };
}

function prismaTables(db: Prisma.TransactionClient): Tables {
  return {
    users: {
      findByEmail: email => db.user.findUnique({ where: { email } }),
      list: () => db.user.findMany(),
      get: id => db.user.findUnique({ where: { id } }),
      create: data => db.user.create({ data }),
      update: data => db.user.update({ where: { id: data.id }, data }),
    },
    rooms: {
      list: () => db.room.findMany(),
      get: id => db.room.findUnique({ where: { id } }),
      create: data => db.room.create({ data }),
      update: data => db.room.update({ where: { id: data.id }, data }),
    },
    bookings: {
      list: () => db.booking.findMany(),
      get: id => db.booking.findUnique({ where: { id } }),
      create: data => db.booking.create({ data }),
      update: data => db.booking.update({ where: { id: data.id }, data }),
    },
  };
}

@Injectable()
export class Store implements OnModuleDestroy {
  readonly tables: Tables;
  private readonly prisma?: PrismaClient;
  private pending = Promise.resolve();

  constructor(clock: Clock) {
    const mode = process.env.STORE_MODE ?? 'postgres';
    if (mode === 'postgres') {
      const url = process.env.DATABASE_URL;
      if (!url) throw new Error('DATABASE_URL is required in PostgreSQL mode');
      this.prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
      this.tables = prismaTables(this.prisma);
    } else if (mode === 'memory') {
      const seed = fixtures(clock.now());
      const users = memoryTable(seed.users);
      this.tables = {
        users: { ...users, findByEmail: async email => (await users.list()).find(user => user.email === email) ?? null },
        rooms: memoryTable(seed.rooms),
        bookings: memoryTable(seed.bookings),
      };
    } else {
      throw new Error('STORE_MODE must be postgres or memory');
    }
  }

  write<T>(operation: (tables: Tables) => Promise<T>): Promise<T> {
    if (this.prisma) {
      return this.prisma.$transaction(async tx => {
        // Hold a database lock across the business-rule reads and the write.
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(5070301)::text`;
        return operation(prismaTables(tx));
      }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
    }

    const result = this.pending.then(() => operation(this.tables));
    this.pending = result.then(() => undefined, () => undefined);
    return result;
  }

  async onModuleDestroy(): Promise<void> {
    await this.prisma?.$disconnect();
  }
}
