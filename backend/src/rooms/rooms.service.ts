import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { requireActor } from '../common/actor.js';
import { Clock } from '../common/clock.js';
import { fieldError } from '../common/errors.js';
import { paginate } from '../common/query.dto.js';
import { Store } from '../data/store.js';
import type { Tables } from '../data/store.js';
import { overlaps } from '../bookings/booking-rules.js';
import type { AvailabilityQuery, CreateRoomDto, ListRoomsQuery, UpdateRoomDto } from './room.dto.js';

@Injectable()
export class RoomsService {
  constructor(private readonly store: Store, private readonly clock: Clock) {}

  async list(actor: string | undefined, query: ListRoomsQuery) {
    const { tables } = this.store;
    await requireActor(tables, actor);
    const search = query.search?.trim().toLowerCase() ?? '';
    const start = query.startTime ? new Date(query.startTime) : undefined;
    const end = query.endTime ? new Date(query.endTime) : undefined;
    if ((start || end) && (!start || !end || end <= start)) {
      throw fieldError('endTime', 'End time must be after start time');
    }
    const bookings = start && end ? await tables.bookings.list() : [];
    const occupied = new Set(start && end
      ? bookings.filter(booking => overlaps(booking, booking.roomId, start, end)).map(booking => booking.roomId)
      : []);
    const rooms = (await tables.rooms.list()).filter(room =>
      room.isActive && room.capacity >= (query.minCapacity ?? 1) &&
      (!query.location || room.location === query.location) &&
      (!query.facility || room.facilities.includes(query.facility)) && !occupied.has(room.id) &&
      (room.name.toLowerCase().includes(search) || room.location.toLowerCase().includes(search)),
    );
    return paginate(rooms.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)), query);
  }

  async get(actorId: string | undefined, id: string) {
    const actor = await requireActor(this.store.tables, actorId);
    const room = await this.find(this.store.tables, id);
    if (!room.isActive && actor.role !== 'ADMIN') throw new NotFoundException('Room not found');
    return room;
  }

  async availability(actor: string | undefined, id: string, query: AvailabilityQuery) {
    const room = await this.get(actor, id);
    const startTime = new Date(query.startTime);
    const endTime = new Date(query.endTime);
    if (endTime <= startTime) throw fieldError('endTime', 'End time must be after start time');
    const bookings = await this.store.tables.bookings.list();
    return { available: room.isActive && !bookings.some(booking => overlaps(booking, id, startTime, endTime)) };
  }

  async schedule(actor: string | undefined, query: AvailabilityQuery) {
    const { tables } = this.store;
    await requireActor(tables, actor);
    const start = new Date(query.startTime);
    const end = new Date(query.endTime);
    if (end <= start || end.getTime() - start.getTime() > 86_400_000) {
      throw fieldError('endTime', 'Choose a schedule range of up to one day');
    }
    const [rooms, bookings] = await Promise.all([tables.rooms.list(), tables.bookings.list()]);
    const activeIds = new Set(rooms.filter(room => room.isActive).map(room => room.id));
    return bookings
      .filter(booking => activeIds.has(booking.roomId) && overlaps(booking, booking.roomId, start, end))
      .map(({ roomId, startTime, endTime }) => ({ roomId, startTime, endTime }));
  }

  create(actor: string | undefined, dto: CreateRoomDto) {
    return this.store.write(async tables => {
      await requireActor(tables, actor, true);
      const now = this.clock.now();
      return tables.rooms.create({
        ...dto, id: randomUUID(), isActive: true, createdAt: now, updatedAt: now,
      });
    });
  }

  update(actor: string | undefined, id: string, dto: UpdateRoomDto) {
    return this.store.write(async tables => {
      await requireActor(tables, actor, true);
      const room = await this.find(tables, id);
      return tables.rooms.update({
        ...room,
        name: dto.name ?? room.name,
        location: dto.location ?? room.location,
        capacity: dto.capacity ?? room.capacity,
        facilities: dto.facilities ?? room.facilities,
        isActive: dto.isActive ?? room.isActive,
        updatedAt: this.clock.now(),
      });
    });
  }

  private async find(tables: Tables, id: string) {
    const room = await tables.rooms.get(id);
    if (!room) throw new NotFoundException('Room not found');
    return room;
  }
}
