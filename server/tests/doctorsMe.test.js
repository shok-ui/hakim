// Integration tests for PUT /api/doctors/me - the doctor self-service
// profile + schedule editor. Boots the real Express app against an ephemeral
// in-memory MongoDB and talks to it over HTTP, so the full middleware chain
// (auth, role check, zod validation, cache busting) is exercised.
process.env.JWT_SECRET = 'test_secret_doctors_me_0123456789abcdef';

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const { createApp } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');
const { closeRedis } = await import('../src/config/redis.js');
const Doctor = (await import('../src/models/doctor.js')).default;

let mongod;
let server;
let base;
const doctorUserId = new mongoose.Types.ObjectId();

function authHeader(role, sub) {
  const token = jwt.sign({ sub: sub ?? doctorUserId.toString(), role }, env.jwtSecret, {
    expiresIn: '1h'
  });
  return { authorization: `Bearer ${token}` };
}

async function call(method, path, { headers = {}, body } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  let json = null;
  try {
    json = await response.json();
  } catch {
    // Some error paths may return an empty body; treat as null.
  }
  return { status: response.status, json };
}

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('hakim'));

  await Doctor.create({
    user: doctorUserId,
    name: 'Dr. Test Writer',
    specialty: 'Cardiology',
    city: 'Tehran',
    experienceYears: 5,
    fee: 500,
    bio: 'Original bio',
    schedule: { workDays: [0, 1, 2], startMinute: 540, endMinute: 1020, slotMinutes: 30 }
  });

  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/doctors`;
});

after(async () => {
  server?.close();
  // The optional Redis client retries forever in this environment; release it
  // so the test process can exit cleanly.
  await closeRedis();
  await mongoose.disconnect();
  await mongod?.stop();
});

test('PUT /me requires authentication', async () => {
  const { status } = await call('PUT', '/me', { body: { bio: 'x' } });
  assert.equal(status, 401);
});

test('PUT /me rejects non-doctor roles', async () => {
  const { status } = await call('PUT', '/me', {
    headers: authHeader('patient'),
    body: { bio: 'x' }
  });
  assert.equal(status, 403);
});

test('PUT /me returns 404 when no profile is linked to the account', async () => {
  const strangerId = new mongoose.Types.ObjectId().toString();
  const { status, json } = await call('PUT', '/me', {
    headers: authHeader('doctor', strangerId),
    body: { bio: 'x' }
  });
  assert.equal(status, 404);
  assert.equal(json.code, 'NO_DOCTOR_PROFILE');
});

test('PUT /me updates profile fields and the weekly schedule', async () => {
  const payload = {
    bio: 'Updated bio with new focus on preventive care',
    city: 'Shiraz',
    fee: 650,
    experienceYears: 7,
    clinicAddress: 'Building 2, Azadi Ave',
    education: ['MD, Tehran University', 'Fellowship, Cardiology'],
    schedule: { workDays: [6, 1, 3], startMinute: 600, endMinute: 1140, slotMinutes: 20 }
  };

  const { status, json } = await call('PUT', '/me', {
    headers: authHeader('doctor'),
    body: payload
  });

  assert.equal(status, 200);
  assert.equal(json.doctor.bio, payload.bio);
  assert.equal(json.doctor.city, 'Shiraz');
  assert.equal(json.doctor.fee, 650);
  assert.deepEqual(json.doctor.schedule.workDays, [6, 1, 3]);
  assert.equal(json.doctor.schedule.slotMinutes, 20);

  const stored = await Doctor.findOne({ user: doctorUserId }).lean();
  assert.equal(stored.clinicAddress, payload.clinicAddress);
  assert.equal(stored.experienceYears, 7);
});

test('PUT /me rejects a schedule whose end is before its start', async () => {
  const { status, json } = await call('PUT', '/me', {
    headers: authHeader('doctor'),
    body: { schedule: { workDays: [1], startMinute: 900, endMinute: 600, slotMinutes: 30 } }
  });
  assert.equal(status, 422);
  assert.equal(json.code, 'VALIDATION_FAILED');
});

test('PUT /me rejects empty work days and unknown fields', async () => {
  const emptyDays = await call('PUT', '/me', {
    headers: authHeader('doctor'),
    body: { schedule: { workDays: [], startMinute: 540, endMinute: 1020, slotMinutes: 30 } }
  });
  assert.equal(emptyDays.status, 422);

  const unknown = await call('PUT', '/me', {
    headers: authHeader('doctor'),
    body: { name: 'Hacker Rename', fee: 100 }
  });
  assert.equal(unknown.status, 422);
});

test('PUT /me does not allow fee outside the allowed range', async () => {
  const { status } = await call('PUT', '/me', {
    headers: authHeader('doctor'),
    body: { fee: -5 }
  });
  assert.equal(status, 422);
});
