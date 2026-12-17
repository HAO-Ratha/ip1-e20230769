import type { Booking, Room, User } from '../generated/prisma/client.js';

export function fixtures(now: Date) {
  const time = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
  const users: User[] = [
    { id: 'admin', name: 'Administrator', email: 'admin@example.test', role: 'ADMIN', passwordHash: null, isActive: true, createdAt: now },
    { id: 'pisey', name: 'Pisey', email: 'pisey@example.test', role: 'USER', passwordHash: null, isActive: true, createdAt: now },
    { id: 'sokha', name: 'Sokha', email: 'sokha@example.test', role: 'USER', passwordHash: null, isActive: true, createdAt: now },
  ];
  const rooms: Room[] = [
    { id: 'r1', name: 'Lotus Room', location: 'Building A', capacity: 8, facilities: ['Whiteboard'] },
    { id: 'r2', name: 'Mekong Room', location: 'Building B', capacity: 12, facilities: ['Projector'] },
    { id: 'r3', name: 'Tonle Room', location: 'Building C', capacity: 20, facilities: ['Projector', 'Whiteboard'] },
  ].map(room => ({ ...room, isActive: true, createdAt: now, updatedAt: now }));
  const bookings: Booking[] = [
    { id: 'demo-cancelled', userId: 'pisey', status: 'CANCELLED', startTime: time(-420), endTime: time(-390), keyIssuedAt: null, returnedAt: null },
    { id: 'demo-completed', userId: 'pisey', status: 'COMPLETED', startTime: time(-360), endTime: time(-330), keyIssuedAt: time(-365), returnedAt: time(-340) },
    { id: 'demo-overdue', userId: 'sokha', status: 'KEY_ISSUED', startTime: time(-180), endTime: time(-120), keyIssuedAt: time(-185), returnedAt: null },
    { id: 'demo-issued', userId: 'admin', status: 'KEY_ISSUED', startTime: time(-10), endTime: time(45), keyIssuedAt: time(-15), returnedAt: null },
  ].map((booking): Booking => ({
    ...booking, status: booking.status as Booking['status'], roomId: 'r3', title: 'Sample meeting',
    createdAt: time(-1440), updatedAt: now,
  }));
  return { users, rooms, bookings };
}
