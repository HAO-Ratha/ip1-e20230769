import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { requireActor } from '../common/actor.js';
import { Clock } from '../common/clock.js';
import { paginate } from '../common/query.dto.js';
import { Store } from '../data/store.js';
import type { Tables } from '../data/store.js';
import type { Booking } from '../generated/prisma/client.js';
import type { CreateBookingDto, ListAdminBookingsQuery, ListBookingsQuery, ListPersonalBookingsQuery, UpdateBookingDto } from './booking.dto.js';
import { canIssueKey, isOverdue, overlaps, validateTime } from './booking-rules.js';

type BookingAction = 'cancel' | 'issue-key' | 'return-key';

@Injectable()
export class BookingsService {
  constructor(private readonly store: Store, private readonly clock: Clock) {}

  async listMine(actor: string | undefined, query: ListPersonalBookingsQuery) {
    const user = await requireActor(this.store.tables, actor);
    const now = this.clock.now();
    const rows = (await this.store.tables.bookings.list()).filter(booking =>
      booking.userId === user.id && (!query.status || booking.status === query.status) &&
      (!query.period || ((booking.status === 'CONFIRMED' || booking.status === 'KEY_ISSUED') &&
        (query.period === 'upcoming' ? booking.endTime > now : booking.endTime <= now))),
    );
    return this.listResponse(rows, query, now);
  }

  async listForAdmin(actor: string | undefined, query: ListAdminBookingsQuery) {
    await requireActor(this.store.tables, actor, true);
    const now = this.clock.now();
    // The calendar filter uses the campus date (UTC+07:00).
    const dateStart = query.date ? new Date(`${query.date}T00:00:00+07:00`).getTime() : undefined;
    const rows = (await this.store.tables.bookings.list()).filter(booking =>
      (!query.status || booking.status === query.status) &&
      (!query.roomId || booking.roomId === query.roomId) &&
      (dateStart === undefined || (booking.startTime.getTime() >= dateStart && booking.startTime.getTime() < dateStart + 86_400_000)) &&
      (query.overdue === undefined || isOverdue(booking, now) === (query.overdue === 'true')),
    );
    return this.listResponse(rows, query, now);
  }

  async stats(actor: string | undefined) {
    const { tables } = this.store;
    await requireActor(tables, actor, true);
    const [bookings, rooms] = await Promise.all([tables.bookings.list(), tables.rooms.list()]);
    const now = this.clock.now();
    const byStatus = { CONFIRMED: 0, KEY_ISSUED: 0, COMPLETED: 0, CANCELLED: 0 };
    const counts = new Map<string, number>();
    let overdue = 0;
    for (const booking of bookings) {
      byStatus[booking.status]++;
      counts.set(booking.roomId, (counts.get(booking.roomId) ?? 0) + 1);
      if (isOverdue(booking, now)) overdue++;
    }
    const byRoom = rooms.map(room => ({ id: room.id, name: room.name, total: counts.get(room.id) ?? 0 }))
      .sort((first, second) => first.name.localeCompare(second.name));
    return { total: bookings.length, byStatus, byRoom, overdue };
  }

  async get(actorId: string | undefined, id: string) {
    const actor = await requireActor(this.store.tables, actorId);
    const booking = await this.find(this.store.tables, id);
    if (actor.role !== 'ADMIN' && booking.userId !== actor.id) throw new NotFoundException('Booking not found');
    return { ...booking, overdue: isOverdue(booking, this.clock.now()) };
  }

  create(actor: string | undefined, dto: CreateBookingDto) {
    return this.store.write(async tables => {
      const user = await requireActor(tables, actor);
      const now = this.clock.now();
      const startTime = new Date(dto.startTime);
      const endTime = new Date(dto.endTime);
      const bookings = await tables.bookings.list();
      if (bookings.some(booking => booking.userId === user.id && isOverdue(booking, now))) {
        throw new ConflictException('Return the key of your previous booking first');
      }
      await this.checkSlot(tables, bookings, dto.roomId, startTime, endTime, now);
      const booking = await tables.bookings.create({
        id: randomUUID(), userId: user.id, roomId: dto.roomId, title: dto.title,
        startTime, endTime, status: 'CONFIRMED', keyIssuedAt: null, returnedAt: null,
        createdAt: now, updatedAt: now,
      });
      return { ...booking, overdue: false };
    });
  }

  update(actor: string | undefined, id: string, dto: UpdateBookingDto) {
    return this.store.write(async tables => {
      const user = await requireActor(tables, actor);
      const booking = await this.find(tables, id);
      if (booking.userId !== user.id) throw new NotFoundException('Booking not found');
      const now = this.clock.now();
      if (booking.status !== 'CONFIRMED' || booking.startTime <= now) {
        throw new BadRequestException('Only upcoming confirmed bookings can be edited');
      }
      const startTime = dto.startTime === undefined ? booking.startTime : new Date(dto.startTime);
      const endTime = dto.endTime === undefined ? booking.endTime : new Date(dto.endTime);
      const bookings = (await tables.bookings.list()).filter(other => other.id !== id);
      await this.checkSlot(tables, bookings, booking.roomId, startTime, endTime, now);
      const updated = await tables.bookings.update({
        ...booking, title: dto.title ?? booking.title, startTime, endTime, updatedAt: now,
      });
      return { ...updated, overdue: false };
    });
  }

  change(actorId: string | undefined, id: string, action: BookingAction) {
    return this.store.write(async tables => {
      const actor = await requireActor(tables, actorId, action !== 'cancel');
      const booking = await this.find(tables, id);
      const now = this.clock.now();
      const updated = { ...booking, updatedAt: now };
      switch (action) {
        case 'cancel':
          if (actor.role !== 'ADMIN' && booking.userId !== actor.id) throw new NotFoundException('Booking not found');
          if (booking.status !== 'CONFIRMED' || (actor.role !== 'ADMIN' && booking.startTime <= now)) {
            throw new BadRequestException('This booking cannot be cancelled');
          }
          updated.status = 'CANCELLED';
          break;
        case 'issue-key':
          if (!canIssueKey(booking, now)) throw new BadRequestException('The key can only be issued within the handover window');
          updated.status = 'KEY_ISSUED';
          updated.keyIssuedAt = now;
          break;
        case 'return-key':
          if (booking.status !== 'KEY_ISSUED') throw new BadRequestException('The key has not been issued');
          updated.status = 'COMPLETED';
          updated.returnedAt = now;
          break;
      }

      const saved = await tables.bookings.update(updated);
      return { ...saved, overdue: isOverdue(saved, now) };
    });
  }

  private async checkSlot(tables: Tables, bookings: Booking[], roomId: string, start: Date, end: Date, now: Date) {
    const room = await tables.rooms.get(roomId);
    if (!room) throw new NotFoundException('Room not found');
    if (!room.isActive) throw new BadRequestException('Room is not available for booking');
    validateTime(start, end, now);
    if (bookings.some(booking => overlaps(booking, roomId, start, end))) {
      throw new ConflictException('Room is already booked for this time');
    }
  }

  private async find(tables: Tables, id: string) {
    const booking = await tables.bookings.get(id);
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  private async listResponse(bookings: Booking[], query: ListBookingsQuery, now: Date) {
    const ordered = bookings.sort((a, b) => b.startTime.getTime() - a.startTime.getTime() || a.id.localeCompare(b.id));
    const page = paginate(ordered, query);
    const users = new Map((await this.store.tables.users.list()).map(user => [user.id, user.name]));
    return {
      ...page,
      data: page.data.map(booking => ({ ...booking, overdue: isOverdue(booking, now), organizerName: users.get(booking.userId) })),
    };
  }
}
