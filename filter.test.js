// node --test   (runs every *.test.js file; Node 22.13 or newer)
const test = require('node:test');
const assert = require('node:assert/strict');
const data = require('./data/internships.json').internships;
const B = require('./filter.js');

test('normalise trims and lower-cases', () => {
  assert.equal(B.normalise('  React  '), 'react');
  assert.equal(B.normalise(undefined), '');
  assert.equal(B.normalise(null), '');
});

test('empty filters show everything', () => {
  assert.equal(B.filterInternships(data, {}).length, 24);
  assert.equal(B.filterInternships(data, { query: '   ', domain: 'all', mode: 'all' }).length, 24);
});

test('search looks at title, domain and skills, ignoring case', () => {
  assert.deepEqual(B.filterInternships(data, { query: 'PYTHON' }).map((i) => i.id), ["INT-111", "INT-118", "INT-121"]);
  assert.deepEqual(B.filterInternships(data, { query: ' figma ' }).map((i) => i.id), ["INT-103", "INT-113", "INT-123"]);
});

test('domain and mode filters', () => {
  assert.deepEqual(B.filterInternships(data, { domain: 'UI/UX' }).map((i) => i.id), ["INT-103", "INT-106", "INT-113", "INT-123"]);
  assert.equal(B.filterInternships(data, { mode: 'Remote' }).length, 12);
});

test('filters combine', () => {
  assert.deepEqual(B.filterInternships(data, { query: 'sql', mode: 'Hybrid' }).map((i) => i.id), ["INT-102", "INT-118"]);
  assert.deepEqual(B.filterInternships(data, { query: 'zzz' }), []);
});

test('the original list is not changed', () => {
  const copy = structuredClone(data);
  B.filterInternships(data, { query: 'data', domain: 'Data Analytics', mode: 'Remote' });
  assert.deepEqual(data, copy);
});

test('uniqueValues is sorted and has no repeats', () => {
  assert.deepEqual(B.uniqueValues(data, 'mode'), ['Hybrid', 'On-site', 'Remote']);
  assert.equal(B.uniqueValues(data, 'domain').length, 8);
});

test('countLabel uses the right word', () => {
  assert.equal(B.countLabel(0), '0 internships');
  assert.equal(B.countLabel(1), '1 internship');
  assert.equal(B.countLabel(12), '12 internships');
});
