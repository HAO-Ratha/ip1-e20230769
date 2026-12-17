import jwt from 'jsonwebtoken';
import 'reflect-metadata';
import 'dotenv/config';
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import { AppModule } from '../dist/app.module.js';
import { Clock } from '../dist/common/clock.js';
import { configureApp } from '../dist/common/errors.js';
import { fixtures } from '../dist/data/fixtures.js';

const epoch = '2032-05-05T02:00:00.000Z';
const time = minutes => new Date(Date.parse(epoch) + minutes * 60_000).toISOString();
const slot = (start, end) => ({ startTime: time(start), endTime: time(end) });
const body = (start = 60, end = 120) => ({ roomId: 'r1', title: 'Group meeting', ...slot(start, end) });
process.env.JWT_SECRET = 'local-test-signing-key-used-only-in-tests';
const actor = (req, id = 'pisey') => req.auth(jwt.sign({}, process.env.JWT_SECRET, { subject: id, expiresIn: 120 }), { type: 'bearer' });

for (const mode of process.env.TEST_DATABASE_URL ? ['memory', 'postgres'] : ['memory']) {
  describe('HTTP API (' + mode + ')', () => {
    let clock;
    let http;
    let apps;
    let db;

    async function start() {
      Clock.prototype.now = () => new Date(clock);
      const app = await NestFactory.create(AppModule, { logger: false });
      apps.push(app);
      configureApp(app);
      await app.init();
      return request(app.getHttpServer());
    }

    beforeEach(async () => {
      clock = epoch;
      apps = [];
      process.env.STORE_MODE = mode;
      if (mode === 'postgres') {
        const url = process.env.TEST_DATABASE_URL;
        assert.equal(new URL(url).pathname, '/campus_booking_test', 'Use the dedicated test database');
        process.env.DATABASE_URL = url;
        db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
        const { users, rooms } = fixtures(new Date(clock));
        await db.$transaction(async tx => {
          await tx.booking.deleteMany();
          await tx.room.deleteMany();
          await tx.user.deleteMany();
          await tx.user.createMany({ data: users });
          await tx.room.createMany({ data: rooms });
        });
      }
      http = await start();
    });

    afterEach(async () => {
      await Promise.all(apps.map(app => app.close()));
      await db?.$disconnect();
    });

    test('registers a campus user, stores a bcrypt hash and logs in with the correct password', async () => {
      const credentials = { email: 'new-user@example.test', password: 'test-password-456' };
      await http.post('/auth/register').send({ ...credentials, name: 'Campus User', role: 'ADMIN' }).expect(400);
      const { body: account } = await http.post('/auth/register').send({ ...credentials, name: 'Campus User' }).expect(201);
      assert.equal(account.user.role, 'USER');
      const duplicate = await http.post('/auth/register').send({ ...credentials, name: 'Campus User' }).expect(409);
      assert.equal(duplicate.body.message, 'Email is already registered');
      assert.ok(!('passwordHash' in account.user) && !('password_hash' in account.user));
      if (db) {
        const saved = await db.user.findUnique({ where: { id: account.user.id } });
        assert.match(saved.passwordHash, /^\$2[ab]\$/);
      }
      await http.post('/auth/login').send({ ...credentials, password: 'wrong-password' }).expect(401);
      const { body: session } = await http.post('/auth/login').send(credentials).expect(200);
      await http.get('/rooms').auth(session.accessToken, { type: 'bearer' }).expect(200);
      await http.get('/admin/bookings').auth(session.accessToken, { type: 'bearer' }).expect(403);
      const { body: profile } = await actor(http.get('/users/' + account.user.id), 'admin').expect(200);
      assert.ok(!('passwordHash' in profile) && !('password_hash' in profile));
      if (mode === 'postgres') {
        const second = await start();
        await second.get('/rooms').auth(account.accessToken, { type: 'bearer' }).expect(200);
      }
    });

    test('requires bearer credentials, rejects an expired JWT, and protects both key actions', async () => {
      const expired = jwt.sign({}, process.env.JWT_SECRET, { subject: 'admin', expiresIn: -1 });
      await http.get('/rooms').auth(expired, { type: 'bearer' }).expect(401);
      await http.get('/rooms').set('x-demo-user', 'admin').expect(401);
      await http.get('/admin/stats').expect(401);
      await actor(http.get('/admin/stats')).expect(403);
      await actor(http.get('/admin/stats'), 'admin').expect(200);
      for (const action of ['issue-key', 'return-key']) {
        const path = '/bookings/missing/' + action;
        await http.patch(path).expect(401);
        await actor(http.patch(path)).expect(403);
        await actor(http.patch(path), 'admin').expect(404);
      }
    });

    test('validates DTOs and returns the same error shape for 400, 401, 403 and 404', async () => {
      const missing = await http.get('/rooms').expect(401);
      assert.deepEqual(missing.body, { statusCode: 401, message: 'Sign in required', fieldErrors: [] });
      await actor(http.get('/rooms/missing')).expect(404);
      await actor(http.post('/rooms')).send({ name: 'Room', location: 'North', capacity: 1, facilities: [] }).expect(403);
      const invalid = await actor(http.post('/rooms'), 'admin')
        .send({ name: 'Room', location: 'North', capacity: 0, facilities: [], extra: true }).expect(400);
      assert.deepEqual(invalid.body.fieldErrors.map(error => error.field).sort(), ['capacity', 'extra']);
      assert.equal(invalid.body.fieldErrors.find(error => error.field === 'capacity').message, 'Capacity must be greater than 0');
      await actor(http.get('/rooms?limit=51')).expect(400);
      await actor(http.get('/rooms/r1/availability').query(slot(90, 70))).expect(400);
      await actor(http.post('/bookings')).send({ ...body(), roomId: 'missing' }).expect(404);
      await actor(http.post('/bookings')).send({ ...body(), endTime: '2032-05-05' }).expect(400);
      const duration = await actor(http.post('/bookings')).send(body(60, 181)).expect(400);
      assert.equal(duration.body.message, 'Booking cannot be longer than 2 hours');
      await actor(http.post('/users'), 'admin').send({ name: 'Person', email: 'invalid' }).expect(400);
    });

    test('applies room and booking filters before paging and validates the limits', async () => {
      const rooms = await actor(http.get('/rooms?search=building&minCapacity=12&limit=1')).expect(200);
      assert.equal(rooms.body.total, 2);
      assert.equal(rooms.body.data.length, 1);
      assert.equal(rooms.body.data[0].name, 'Mekong Room');
      const end = await actor(http.get('/rooms?search=building&minCapacity=12&limit=1&page=3')).expect(200);
      assert.deepEqual(end.body, { data: [], total: 2, page: 3, limit: 1 });
      const first = await actor(http.post('/bookings')).send(body()).expect(201);
      const occupied = await actor(http.get('/rooms/r1/availability')).query(slot(60, 120)).expect(200);
      assert.equal(occupied.body.available, false);
      const adjacent = await actor(http.get('/rooms/r1/availability')).query(slot(120, 180)).expect(200);
      assert.equal(adjacent.body.available, true);
      await actor(http.post('/bookings')).send({ ...body(), roomId: 'r2' }).expect(201);
      const own = await actor(http.get('/bookings/me?status=CONFIRMED&limit=1')).expect(200);
      assert.equal(own.body.total, 2);
      assert.equal(own.body.data.length, 1);
      const admin = await actor(http.get('/admin/bookings'), 'admin')
        .query({ roomId: 'r1', date: '2032-05-05', status: 'CONFIRMED', overdue: false }).expect(200);
      assert.deepEqual(admin.body.data.map(row => row.id), [first.body.id]);
      const stats = await actor(http.get('/admin/stats'), 'admin').expect(200);
      assert.equal(stats.body.byStatus.CONFIRMED, 2);
      assert.equal(stats.body.byRoom.find(room => room.id === 'r1').total, 1);
      const free = await actor(http.get('/rooms')).query({ ...slot(60, 120), limit: 1 }).expect(200);
      assert.ok(!free.body.data.some(row => row.id === 'r1' || row.id === 'r2'));
      for (const [path, identity] of [['/rooms', 'pisey'], ['/bookings/me', 'pisey'], ['/admin/bookings', 'admin']]) {
        await actor(http.get(path).query({ page: 0 }), identity).expect(400);
        await actor(http.get(path).query({ limit: 51 }), identity).expect(400);
      }
      await actor(http.get('/bookings/me?status=UNKNOWN')).expect(400);
      await actor(http.get('/admin/bookings?status=UNKNOWN'), 'admin').expect(400);
    });

    test('creates, reads, updates and deactivates users and rooms', async () => {
      const person = await actor(http.post('/users'), 'admin')
        .send({ name: 'Person', email: 'person@example.test' }).expect(201);
      const userPath = '/users/' + person.body.id;
      assert.equal(person.body.role, 'USER');
      await actor(http.get(userPath), 'admin').expect(200);
      await actor(http.patch(userPath), 'admin').send({ name: 'New name' }).expect(200);
      await actor(http.delete(userPath), 'admin').expect(204, '');
      await actor(http.get('/rooms'), person.body.id).expect(401);

      const created = await actor(http.post('/rooms'), 'admin')
        .send({ name: 'Library', location: 'North', capacity: 4, facilities: ['Board'] }).expect(201);
      const roomId = created.body.id;
      const roomPath = '/rooms/' + roomId;
      await actor(http.get(roomPath)).expect(200);
      const updated = await actor(http.patch(roomPath), 'admin').send({ capacity: 6 }).expect(200);
      assert.equal(updated.body.capacity, 6);
      const reserved = await actor(http.post('/bookings')).send({ ...body(), roomId }).expect(201);
      await actor(http.delete(roomPath), 'admin').expect(204, '');
      await actor(http.get(roomPath)).expect(404);
      await actor(http.get('/bookings/' + reserved.body.id)).expect(200);
      const inactive = await actor(http.post('/bookings')).send({ ...body(180, 240), roomId }).expect(400);
      assert.equal(inactive.body.message, 'Room is not available for booking');
    });

    test('supports booking CRUD, owner checks, overlap, adjacency and cancellation', async () => {
      const created = await actor(http.post('/bookings')).send(body()).expect(201);
      const path = '/bookings/' + created.body.id;
      await actor(http.get(path)).expect(200);
      await actor(http.get(path), 'sokha').expect(404);
      await actor(http.patch(path), 'admin').send({ title: 'Not mine' }).expect(404);
      const conflict = await actor(http.post('/bookings')).send(body(90, 140)).expect(409);
      assert.equal(conflict.body.message, 'Room is already booked for this time');
      await actor(http.post('/bookings')).send(body(120, 180)).expect(201);
      await actor(http.patch(path)).send(slot(61, 121)).expect(409);
      await actor(http.patch(path)).send({ title: 'Updated title' }).expect(200);
      const list = await actor(http.get('/bookings/me?status=CONFIRMED')).expect(200);
      assert.equal(list.body.total, 2);
      await actor(http.delete(path)).expect(204, '');
      const history = await actor(http.get(path)).expect(200);
      assert.equal(history.body.status, 'CANCELLED');
      await actor(http.post('/bookings')).send(body()).expect(201);
    });

    test('shares only busy intervals with other users and updates the schedule after cancellation', async () => {
      const { body: booking } = await actor(http.post('/bookings')).send(body()).expect(201);
      const range = slot(60, 150);
      await http.get('/rooms/schedule').query(range).expect(401);
      await actor(http.get('/rooms/schedule'), 'sokha').query(slot(0, 1441)).expect(400);
      const schedule = await actor(http.get('/rooms/schedule'), 'sokha').query(range).expect(200);
      assert.deepEqual(schedule.body, [{ roomId: booking.roomId, ...slot(60, 120) }]);
      await actor(http.patch('/bookings/' + booking.id + '/cancel')).expect(200);
      const free = await actor(http.get('/rooms/schedule'), 'sokha').query(range).expect(200);
      assert.deepEqual(free.body, []);
    });

    test('allows CORS preflight only from the configured frontend origin', async () => {
      const allowed = 'http://frontend.example.test';
      const previous = process.env.CORS_ORIGINS;
      process.env.CORS_ORIGINS = allowed;
      try {
        const server = await start();
        const preflight = origin => server.options('/bookings')
          .set('Origin', origin)
          .set('Access-Control-Request-Method', 'POST')
          .set('Access-Control-Request-Headers', 'content-type,authorization');
        const response = await preflight(allowed).expect(204);
        assert.equal(response.headers['access-control-allow-origin'], allowed);
        assert.match(response.headers['access-control-allow-headers'], /authorization/i);
        const unlisted = await preflight('http://other.example.test');
        assert.equal(unlisted.headers['access-control-allow-origin'], undefined);
      } finally {
        if (previous === undefined) delete process.env.CORS_ORIGINS;
        else process.env.CORS_ORIGINS = previous;
      }
    });

    test('enforces the key issue window, overdue blocking and return with a controllable clock', async () => {
      const created = await actor(http.post('/bookings')).send(body()).expect(201);
      const path = '/bookings/' + created.body.id;
      clock = time(44);
      await actor(http.patch(path + '/issue-key'), 'admin').expect(400);
      clock = time(45);
      await actor(http.patch(path + '/issue-key')).expect(403);
      const issued = await actor(http.patch(path + '/issue-key'), 'admin').expect(200);
      assert.equal(issued.body.keyIssuedAt, clock);
      assert.equal(issued.body.status, 'KEY_ISSUED');
      await actor(http.patch(path + '/cancel')).expect(400);
      clock = time(120);
      const onTime = await actor(http.get('/admin/bookings?overdue=true'), 'admin').expect(200);
      assert.ok(!onTime.body.data.some(item => item.id === created.body.id));
      clock = time(121);
      const overdue = await actor(http.get('/admin/bookings?overdue=true'), 'admin').expect(200);
      assert.ok(overdue.body.data.some(item => item.id === created.body.id && item.overdue));
      const blocked = await actor(http.post('/bookings')).send(body(180, 240)).expect(409);
      assert.equal(blocked.body.message, 'Return the key of your previous booking first');
      const returned = await actor(http.patch(path + '/return-key'), 'admin').expect(200);
      assert.equal(returned.body.returnedAt, clock);
      assert.equal(returned.body.status, 'COMPLETED');
      await actor(http.post('/bookings')).send(body(180, 240)).expect(201);
    });

    test('early return releases the remaining time immediately', async () => {
      const created = await actor(http.post('/bookings')).send(body()).expect(201);
      const path = '/bookings/' + created.body.id;
      clock = time(60);
      await actor(http.patch(path + '/issue-key'), 'admin').expect(200);
      await actor(http.post('/bookings')).send(body(75, 105)).expect(409);
      await actor(http.patch(path + '/return-key'), 'admin').expect(200);
      await actor(http.post('/bookings')).send(body(75, 105)).expect(201);
    });

    test('accepts exactly one of two concurrent overlapping requests', async () => {
      const second = mode === 'postgres' ? await start() : http;
      const results = await Promise.all([
        actor(http.post('/bookings')).send(body()),
        actor(second.post('/bookings')).send(body()),
      ]);
      assert.deepEqual(results.map(result => result.status).sort(), [201, 409]);
    });

    if (mode === 'postgres') {
      test('preserves bookings across API restart and rejects overlap in PostgreSQL itself', async () => {
        const { body: saved } = await actor(http.post('/bookings')).send(body()).expect(201);
        await apps.pop().close();
        http = await start();
        const fetched = await actor(http.get('/bookings/' + saved.id)).expect(200);
        assert.equal(fetched.body.title, saved.title);
        await assert.rejects(db.booking.create({ data: {
          id: 'direct-overlap', userId: 'sokha', roomId: 'r1', title: 'Conflicting slot',
          startTime: new Date(time(61)), endTime: new Date(time(121)),
        } }), error => /booking_no_overlap|23P01|exclusion/i.test(error.message));
      });
    }
  });
}
