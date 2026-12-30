/**
 * API integration tests (node:test + fetch). Run with: npm test
 * Uses the real MongoDB Atlas cluster from .env but a SEPARATE database ("trackit_test"),
 * which is dropped at the end, so real data is never touched.
 */
require('dotenv').config({ quiet: true });
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
const app = require('../app');

let server;
let base;

const call = async (method, path, body, raw) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};

const valid = (over = {}) => ({
  companyName: 'Acme Corp', position: 'Software Intern', jobDescription: 'Build things',
  applicationDate: '2026-12-01', status: 'Applied', location: 'Remote', jobType: 'Internship',
  notes: 'Referral from a friend', ...over,
});

before(async () => {
  assert.ok(process.env.MONGODB_URI, 'MONGODB_URI missing: create server/.env first');
  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'trackit_test', serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

describe('health & routing', () => {
  test('GET /api/health -> 200', async () => {
    const r = await call('GET', '/api/health');
    assert.equal(r.status, 200);
  });
  test('unknown route -> 404 JSON', async () => {
    const r = await call('GET', '/api/nope');
    assert.equal(r.status, 404);
    assert.equal(r.body.success, false);
  });
  test('malformed JSON body -> 400 without stack trace', async () => {
    const r = await call('POST', '/api/applications', null, '{bad json');
    assert.equal(r.status, 400);
    assert.equal(r.body.message, 'Malformed JSON in request body');
    assert.equal(r.body.stack, undefined);
  });
});

describe('create (POST)', () => {
  test('valid application -> 201 with defaults and timestamps', async () => {
    const r = await call('POST', '/api/applications', valid());
    assert.equal(r.status, 201);
    assert.ok(r.body.data._id);
    assert.equal(r.body.data.status, 'Applied');
    assert.ok(r.body.data.createdAt);
  });
  test('trims whitespace in text fields', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: '  Trim Co  ' }));
    assert.equal(r.body.data.companyName, 'Trim Co');
  });
  test('empty body -> 400 listing each required field', async () => {
    const r = await call('POST', '/api/applications', {});
    assert.equal(r.status, 400);
    const fields = r.body.errors.map((e) => e.field).sort();
    assert.deepEqual(fields, ['applicationDate', 'companyName', 'jobType', 'location', 'position']);
  });
  test('company name too short -> 400', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'A' }));
    assert.equal(r.status, 400);
  });
  test('invalid status -> 400', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'S1', status: 'Maybe' }));
    assert.equal(r.status, 400);
  });
  test('invalid job type -> 400', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'S2', jobType: 'Hobby' }));
    assert.equal(r.status, 400);
  });
  test('invalid date string -> 400', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'S3', applicationDate: 'not-a-date' }));
    assert.equal(r.status, 400);
  });
  test('future application date -> 400', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'S4', applicationDate: '2099-01-01' }));
    assert.equal(r.status, 400);
  });
  test('interview before application date -> 400', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'S5', interviewDate: '2026-11-01T10:00:00Z' }));
    assert.equal(r.status, 400);
  });
  test('Interview Scheduled without interview date -> 400', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'S6', status: 'Interview Scheduled' }));
    assert.equal(r.status, 400);
    assert.equal(r.body.errors[0].field, 'interviewDate');
  });
  test('over-long notes -> 400', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'S7', notes: 'x'.repeat(1001) }));
    assert.equal(r.status, 400);
  });
  test('duplicate (case-insensitive, same day) -> 409', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'ACME corp', position: 'software intern' }));
    assert.equal(r.status, 409);
  });
  test('same company+position on a different day is allowed', async () => {
    const r = await call('POST', '/api/applications', valid({ applicationDate: '2026-12-02' }));
    assert.equal(r.status, 201);
  });
  test('unknown/protected fields are ignored (no mass assignment)', async () => {
    const r = await call('POST', '/api/applications', valid({ companyName: 'Mass Co', _id: '64b7f0c2e4b0a1a1a1a1a1a1', hacked: true }));
    assert.equal(r.status, 201);
    assert.notEqual(r.body.data._id, '64b7f0c2e4b0a1a1a1a1a1a1');
    assert.equal(r.body.data.hacked, undefined);
  });
});

describe('read (GET)', () => {
  let id;
  before(async () => {
    await call('POST', '/api/applications', valid({ companyName: 'Zeta Labs', position: 'Data Analyst', location: 'Pune', status: 'Selected', applicationDate: '2026-10-01' }));
    await call('POST', '/api/applications', valid({ companyName: 'Orbit', position: 'Frontend Dev', location: 'Delhi', status: 'Rejected', applicationDate: '2026-11-15' }));
    const r = await call('POST', '/api/applications', valid({ companyName: 'Lookup Inc', applicationDate: '2026-09-05' }));
    id = r.body.data._id;
  });

  test('list -> 200 with count', async () => {
    const r = await call('GET', '/api/applications');
    assert.equal(r.status, 200);
    assert.equal(r.body.count, r.body.data.length);
    assert.ok(r.body.count >= 5);
  });
  test('default sort is newest application date first', async () => {
    const r = await call('GET', '/api/applications');
    const dates = r.body.data.map((a) => a.applicationDate);
    assert.deepEqual(dates, [...dates].sort().reverse());
  });
  test('sort=asc is oldest first', async () => {
    const r = await call('GET', '/api/applications?sort=asc');
    const dates = r.body.data.map((a) => a.applicationDate);
    assert.deepEqual(dates, [...dates].sort());
  });
  test('invalid sort -> 400', async () => {
    assert.equal((await call('GET', '/api/applications?sort=sideways')).status, 400);
  });
  test('filter by status', async () => {
    const r = await call('GET', '/api/applications?status=Selected');
    assert.ok(r.body.count >= 1);
    assert.ok(r.body.data.every((a) => a.status === 'Selected'));
  });
  test('invalid status filter -> 400', async () => {
    assert.equal((await call('GET', '/api/applications?status=Nope')).status, 400);
  });
  test('search is case-insensitive and matches company', async () => {
    const r = await call('GET', '/api/applications?search=zeta');
    assert.equal(r.body.count, 1);
    assert.equal(r.body.data[0].companyName, 'Zeta Labs');
  });
  test('search matches position and location', async () => {
    assert.equal((await call('GET', '/api/applications?search=frontend')).body.count, 1);
    assert.equal((await call('GET', '/api/applications?search=pune')).body.count, 1);
  });
  test('search + status combine', async () => {
    assert.equal((await call('GET', '/api/applications?search=zeta&status=Rejected')).body.count, 0);
  });
  test('regex characters in search are treated literally (no error)', async () => {
    const r = await call('GET', '/api/applications?search=' + encodeURIComponent('(.*['));
    assert.equal(r.status, 200);
    assert.equal(r.body.count, 0);
  });
  test('get by id -> 200', async () => {
    const r = await call('GET', `/api/applications/${id}`);
    assert.equal(r.status, 200);
    assert.equal(r.body.data.companyName, 'Lookup Inc');
  });
  test('malformed id -> 400', async () => {
    assert.equal((await call('GET', '/api/applications/123')).status, 400);
  });
  test('well-formed but missing id -> 404', async () => {
    assert.equal((await call('GET', '/api/applications/64b7f0c2e4b0a1a1a1a1a1a1')).status, 404);
  });
  test('stats: totals add up and recent is capped at 5', async () => {
    const r = await call('GET', '/api/applications/stats');
    assert.equal(r.status, 200);
    const { total, byStatus, recent } = r.body.data;
    assert.equal(Object.values(byStatus).reduce((a, b) => a + b, 0), total);
    assert.ok(recent.length <= 5);
    assert.deepEqual(Object.keys(byStatus).sort(), ['Applied', 'Interview Scheduled', 'Rejected', 'Selected']);
  });
});

describe('update (PUT) & delete (DELETE)', () => {
  let id;
  before(async () => {
    id = (await call('POST', '/api/applications', valid({ companyName: 'Editable Ltd' }))).body.data._id;
  });

  test('partial update -> 200 and persisted', async () => {
    const r = await call('PUT', `/api/applications/${id}`, { status: 'Interview Scheduled', interviewDate: '2026-12-20T10:00:00Z' });
    assert.equal(r.status, 200);
    const again = await call('GET', `/api/applications/${id}`);
    assert.equal(again.body.data.status, 'Interview Scheduled');
    assert.equal(again.body.data.companyName, 'Editable Ltd');
  });
  test('clearing interview date while still Interview Scheduled -> 400', async () => {
    const r = await call('PUT', `/api/applications/${id}`, { interviewDate: null });
    assert.equal(r.status, 400);
  });
  test('invalid update -> 400 and record unchanged', async () => {
    const r = await call('PUT', `/api/applications/${id}`, { companyName: '' });
    assert.equal(r.status, 400);
    assert.equal((await call('GET', `/api/applications/${id}`)).body.data.companyName, 'Editable Ltd');
  });
  test('update that collides with another record -> 409', async () => {
    const r = await call('PUT', `/api/applications/${id}`, { companyName: 'Acme Corp', position: 'Software Intern', applicationDate: '2026-12-01' });
    assert.equal(r.status, 409);
  });
  test('update with malformed id -> 400, missing id -> 404', async () => {
    assert.equal((await call('PUT', '/api/applications/xyz', { notes: 'x' })).status, 400);
    assert.equal((await call('PUT', '/api/applications/64b7f0c2e4b0a1a1a1a1a1a1', { notes: 'x' })).status, 404);
  });
  test('delete -> 200, then GET and repeat DELETE -> 404', async () => {
    assert.equal((await call('DELETE', `/api/applications/${id}`)).status, 200);
    assert.equal((await call('GET', `/api/applications/${id}`)).status, 404);
    assert.equal((await call('DELETE', `/api/applications/${id}`)).status, 404);
  });
  test('delete with malformed id -> 400', async () => {
    assert.equal((await call('DELETE', '/api/applications/abc')).status, 400);
  });
});

describe('database failure handling', () => {
  test('API returns 503 (no crash, no internals leaked) when the DB connection is down', async () => {
    await mongoose.disconnect();
    const r = await call('GET', '/api/applications');
    assert.equal(r.status, 503);
    assert.equal(r.body.message, 'Database unavailable. Please try again shortly.');
    // reconnect so the `after` hook can clean up
    await mongoose.connect(process.env.MONGODB_URI, { dbName: 'trackit_test', serverSelectionTimeoutMS: 10000 });
  });
});
