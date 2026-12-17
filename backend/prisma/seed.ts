import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { fixtures } from '../src/data/fixtures.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const { users, rooms, bookings } = fixtures(new Date());
try {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const userPassword = process.env.SEED_USER_PASSWORD;
  for (const password of [adminPassword, userPassword]) {
    if (!password || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      throw new Error('Set both seed passwords to 8 or more characters and at most 72 UTF-8 bytes');
    }
  }
  if (adminPassword === userPassword) throw new Error('Use different admin and campus-user seed passwords');
  const seedUsers = await Promise.all(users.map(async user => ({
    ...user, passwordHash: await bcrypt.hash((user.role === 'ADMIN' ? adminPassword : userPassword)!, 12),
  })));
  await prisma.$transaction(async tx => {
    for (const data of seedUsers) {
      await tx.user.upsert({ where: { id: data.id }, create: data, update: {} });
      await tx.user.updateMany({
        where: { id: data.id, passwordHash: null }, data: { passwordHash: data.passwordHash },
      });
    }
    for (const data of rooms) await tx.room.upsert({ where: { id: data.id }, create: data, update: {} });
    for (const data of bookings) await tx.booking.upsert({ where: { id: data.id }, create: data, update: {} });
  });
} finally {
  await prisma.$disconnect();
}
