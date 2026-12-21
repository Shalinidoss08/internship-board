// API tests. Run with: npm test   (uses a temporary in-memory database)
process.env.DB_PATH = ':memory:';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('./server');
const { db } = require('./db');
const seed = require('../data/internships.json').internships;

let server;
let base;

before(async () => {
  const insert = db.prepare(`INSERT INTO internships VALUES (@id, @title, @domain, @mode, @location,
    @skills, @openings, @team, @summary, @duration_weeks, @apply_by, @applications_open, @organisation)`);
  for (const item of seed) {
    insert.run({ ...item, skills: JSON.stringify(item.skills), applications_open: Number(item.applications_open) });
  }
  await new Promise((done) => { server = app.listen(0, '127.0.0.1', done); });
  base = `http://127.0.0.1:${server.address().port}/api/internships`;
});
after(() => server.close());

async function call(method, path = '', body, type = 'application/json') {
  const res = await fetch(base + path, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': type },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const { id, ...fields } = seed[0];

test('list is paginated', async () => {
  const first = await call('GET');
  assert.equal(first.body.data.length, 10);
  assert.deepEqual(first.body.pagination, { page: 1, limit: 10, total: 24, totalPages: 3 });
  assert.equal((await call('GET', '?page=3')).body.data.length, 4);
  assert.equal((await call('GET', '?page=9')).body.data.length, 0);
  for (const query of ['?page=0', '?limit=101', '?limit=abc', '?page=1&page=2']) {
    assert.equal((await call('GET', query)).status, 400, query);
  }
});

test('get by ID returns the seed record unchanged', async () => {
  assert.deepEqual((await call('GET', '/INT-101')).body.data, seed[0]);
  assert.equal((await call('GET', '/INT-999')).status, 404);
  assert.equal((await call('GET', '/abc')).status, 400);
});

test('create, update and delete', async () => {
  const made = await call('POST', '', fields);
  assert.equal(made.status, 201);
  assert.equal(made.body.data.id, 'INT-125');
  const changed = await call('PUT', '/INT-125', { ...made.body.data, openings: 7 });
  assert.equal(changed.status, 200);
  assert.equal(changed.body.data.openings, 7);
  assert.equal((await call('DELETE', '/INT-125')).status, 204);
  assert.equal((await call('DELETE', '/INT-125')).status, 404);
  assert.equal((await call('POST', '', fields)).body.data.id, 'INT-126'); // IDs are not reused
});

test('invalid input is rejected', async () => {
  const bad = { ...fields, title: ' ', mode: 'Office', openings: '2', apply_by: '2027-02-30', extra: 1, id: 'INT-1' };
  const res = await call('POST', '', bad);
  assert.equal(res.status, 400);
  assert.deepEqual(res.body.error.details.map((d) => d.field).sort(),
    ['apply_by', 'extra', 'id', 'mode', 'openings', 'title']);
  assert.equal((await call('PUT', '/INT-101', { title: 'Only a title' })).status, 400);
  assert.equal((await call('PUT', '/INT-101', { ...fields, id: 'INT-102' })).status, 400);
  assert.equal((await call('PUT', '/INT-999', fields)).status, 404);
  assert.equal((await call('POST', '', '{oops')).body.error.code, 'INVALID_JSON');
  assert.equal((await call('POST', '', 'hi', 'text/plain')).status, 415);
  assert.equal((await call('POST', '', [])).status, 400);
  assert.equal((await call('POST', '', { summary: 'x'.repeat(30000) })).status, 413);
  assert.equal((await call('PATCH', '/INT-101')).status, 405);
  assert.deepEqual((await call('GET', '/INT-101')).body.data, seed[0]);
});

test('server errors return a safe 500', async (t) => {
  t.mock.method(console, 'error', () => {});
  db.exec('ALTER TABLE internships RENAME TO moved');
  const res = await call('GET', '/INT-101');
  db.exec('ALTER TABLE moved RENAME TO internships');
  assert.equal(res.status, 500);
  assert.equal(res.body.error.message, 'Something went wrong on the server');
});
