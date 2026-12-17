import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const url = process.env.DATABASE_URL;
if (!url || new URL(url).pathname !== '/campus_booking_scale') {
  throw new Error('Scale seed requires the dedicated campus_booking_scale database');
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const roomId = (i: number) => `scale-room-${String(i).padStart(4, '0')}`;
const epoch = Date.UTC(2031, 0, 1, 3);
const hour = 3_600_000;
try {
  const owner = await db.user.findUniqueOrThrow({ where: { email: 'pisey@example.test' } });
  await db.room.createMany({
    data: Array.from({ length: 1000 }, (_, i) => ({
      id: roomId(i), name: `Scale Room ${i}`, location: 'Scale Building',
      capacity: 4 + i % 20, facilities: ['Whiteboard'],
    })),
    skipDuplicates: true,
  });
  for (let day = 0; day < 10; day++) {
    await db.booking.createMany({
      data: Array.from({ length: 1000 }, (_, i) => ({
        id: `scale-booking-${day}-${i}`, roomId: roomId(i), userId: owner.id,
        title: 'Scale demonstration', startTime: new Date(epoch + day * 24 * hour),
        endTime: new Date(epoch + day * 24 * hour + hour),
      })),
      skipDuplicates: true,
    });
  }
  const rooms = await db.room.count({ where: { id: { startsWith: 'scale-room-' } } });
  const bookings = await db.booking.count({ where: { id: { startsWith: 'scale-booking-' } } });
  console.log(`Scale seed contains ${rooms} rooms and ${bookings} bookings.`);
} finally {
  await db.$disconnect();
}
