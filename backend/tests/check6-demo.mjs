import 'dotenv/config';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';

const envFile = process.env.DOTENV_CONFIG_PATH;
if (!envFile || new URL(process.env.DATABASE_URL).pathname !== '/campus_booking_scale') {
  throw new Error('Use the isolated Check 6 Compose environment and campus_booking_scale database');
}
const portA = process.env.CHECK6_PORT_A ?? '3361';
const portB = process.env.CHECK6_PORT_B ?? '3362';
const base = port => `http://127.0.0.1:${port}`;
const servers = [];
const compose = (...args) => {
  const result = spawnSync('docker', ['compose', '-p', 'campus-booking-check6', '--env-file', envFile, ...args],
    { stdio: 'inherit', timeout: 45_000 });
  assert.equal(result.status, 0, `Compose ${args[0]} failed`);
};
async function call(port, path, { token, body } = {}) {
  const response = await fetch(base(port) + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(9000),
  });
  return { status: response.status, data: await response.json() };
}

async function login(port, email, password) {
  const result = await call(port, '/auth/login', { body: { email, password } });
  assert.equal(result.status, 200);
  return result.data.accessToken;
}

let stopped = false;
try {
  for (const port of [portA, portB]) {
    const server = spawn(process.execPath, ['dist/main.js'], {
      env: { ...process.env, PORT: port, API_HOST: '127.0.0.1', STORE_MODE: 'postgres' },
      stdio: ['ignore', 'ignore', 'ignore'],
    });
    servers.push(server);
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (server.exitCode !== null) throw new Error(`API on port ${port} exited`);
      const response = await call(port, '/rooms').catch(() => null);
      if (response?.status === 401) { ready = true; break; }
      await delay(200);
    }
    assert.ok(ready, `API on port ${port} never became ready`);
  }
  const user = await login(portA, 'pisey@example.test', process.env.SEED_USER_PASSWORD);
  const admin = await login(portA, 'admin@example.test', process.env.SEED_ADMIN_PASSWORD);
  for (const [path, token, minimum] of [
    ['/rooms?limit=50', user, 1000], ['/bookings/me?limit=50', user, 10000], ['/admin/bookings?limit=50', admin, 10000],
  ]) {
    const started = performance.now();
    const result = await call(portB, path, { token });
    const elapsed = performance.now() - started;
    assert.equal(result.status, 200);
    assert.equal(result.data.data.length, 50);
    assert.ok(result.data.total >= minimum);
    console.log(`${path}: ${elapsed.toFixed(0)} ms, total=${result.data.total}`);
    assert.ok(elapsed < 2000);
  }
  const title = `Check 6 demo ${randomUUID()}`;
  const start = Date.now() + 5 * 60_000 + Math.floor(Math.random() * 30 * 86_400_000);
  const body = { title, roomId: 'scale-room-0000', startTime: new Date(start).toISOString(), endTime: new Date(start + 60_000).toISOString() };
  const race = await Promise.all([call(portA, '/bookings', { token: user, body }), call(portB, '/bookings', { token: user, body })]);
  assert.deepEqual(race.map(item => item.status).sort(), [201, 409]);
  console.log('Two API processes accepted the same JWT and returned exactly one 201 and one 409.');

  const recovery = { ...body, roomId: 'scale-room-0001', title: title + ' recovery' };
  const blocker = new pg.Client({ connectionString: process.env.DATABASE_URL });
  blocker.on('error', () => {});
  await blocker.connect();
  let failure;
  try {
    await blocker.query('SELECT pg_advisory_lock(5070301)');
    const interrupted = call(portA, '/bookings', { token: user, body: recovery }).catch(error => ({ error }));
    let blocked = false;
    for (let attempt = 0; attempt < 30; attempt++) {
      const { rows } = await blocker.query(
        "SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event = 'advisory') AS waiting",
      );
      if (rows[0].waiting) { blocked = true; break; }
      await delay(100);
    }
    assert.ok(blocked, 'The booking transaction must be in progress before stopping PostgreSQL');
    stopped = true;
    compose('stop', 'db');
    failure = await interrupted;
    if (failure.error) throw failure.error;
  } finally {
    await blocker.end();
  }
  assert.ok(failure.status >= 500);
  assert.equal(failure.data.statusCode, failure.status);
  assert.equal(typeof failure.data.message, 'string');
  assert.ok(Array.isArray(failure.data.fieldErrors));
  compose('up', '-d', '--wait', 'db');
  stopped = false;
  const availability = new URLSearchParams({ startTime: recovery.startTime, endTime: recovery.endTime });
  const beforeRetry = await call(portB, `/rooms/${recovery.roomId}/availability?${availability}`, { token: user });
  assert.equal(beforeRetry.data.available, true);
  assert.equal((await call(portA, '/bookings', { token: user, body: recovery })).status, 201);
  console.log(`DB outage returned JSON ${failure.status}, saved no partial booking, and accepted a retry after restart.`);
} finally {
  try { if (stopped) compose('up', '-d', '--wait', 'db'); }
  finally { for (const server of servers) server.kill(); }
}
