import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { fixtures } from '../src/data/fixtures.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const { users, rooms, bookings } = fixtures(new Date());
try {
  await prisma.$transaction(async tx => {
    for (const data of users) await tx.user.upsert({ where: { id: data.id }, create: data, update: {} });
    for (const data of rooms) await tx.room.upsert({ where: { id: data.id }, create: data, update: {} });
    for (const data of bookings) await tx.booking.upsert({ where: { id: data.id }, create: data, update: {} });
  });
} finally {
  await prisma.$disconnect();
}
