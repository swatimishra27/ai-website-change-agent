import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATA_FILE = join(mkdtempSync(join(tmpdir(), 'eo-')), 'messages.json');
process.env.RATE_LIMIT_MAX = '100';
const { createApp } = await import('../src/app.js');
const { validate, findAll } = await import('../src/models/message.model.js');
const { createRateLimiter } = await import('../src/middleware/rateLimit.js');

let server, base;
test.before(async () => {
  await new Promise((r) => { server = createApp().listen(0, r); });
  base = `http://localhost:${server.address().port}`;
});
test.after(() => server.close());

const post = (body) => fetch(`${base}/api/contact`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
const good = { name: 'Ada Lovelace', email: 'ada@example.io', message: 'Hello there, lovely coffee!' };

test('model: empty form fails on every field', () => {
  assert.deepEqual(Object.keys(validate({}).errors).sort(), ['email', 'message', 'name']);
});

test('model: field rules', () => {
  assert.ok(validate({ ...good, name: 'A' }).errors.name);
  assert.ok(validate({ ...good, name: 'R2D2' }).errors.name);
  assert.ok(validate({ ...good, name: "Siobhán O'Neil-Smith" }).errors.name === undefined);
  assert.ok(validate({ ...good, email: 'a@b' }).errors.email);
  assert.ok(validate({ ...good, email: 'a b@c.com' }).errors.email);
  assert.ok(validate({ ...good, message: 'short' }).errors.message);
  assert.ok(validate({ ...good, message: 'x'.repeat(501) }).errors.message);
  assert.deepEqual(validate(good).errors, {});
});

test('model: non-string input does not crash', () => {
  assert.equal(Object.keys(validate({ name: 5, email: {}, message: [] }).errors).length, 3);
});

test('GET /api/health', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
});

test('POST /api/contact rejects invalid input with 400 and field errors', async () => {
  const res = await post({ name: 'A', email: 'nope', message: '' });
  const data = await res.json();
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(data.errors).sort(), ['email', 'message', 'name']);
});

test('POST /api/contact accepts valid input with 201 and stores it', async () => {
  const before = findAll().length;
  const res = await post(good);
  assert.equal(res.status, 201);
  assert.match((await res.json()).message, /Thanks Ada/);
  assert.equal(findAll().length, before + 1);
});

test('honeypot: bots get a fake success and nothing is stored', async () => {
  const before = findAll().length;
  const res = await post({ ...good, company: 'Spam Inc' });
  assert.equal(res.status, 201);
  assert.equal(findAll().length, before);
});

test('malformed JSON returns 400 JSON, not a crash', async () => {
  const res = await fetch(`${base}/api/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  assert.equal(res.status, 400);
});

test('unknown /api route returns JSON 404', async () => {
  assert.equal((await fetch(`${base}/api/nope`)).status, 404);
});

test('rate limiter blocks after max requests', () => {
  const limit = createRateLimiter({ windowMs: 60_000, max: 2 });
  const res = { set() {}, status(c) { this.code = c; return this; }, json() { return this; } };
  let passed = 0;
  for (let i = 0; i < 3; i++) limit({ ip: '1.1.1.1' }, res, () => passed++);
  assert.equal(passed, 2);
  assert.equal(res.code, 429);
});

test('newsletter: invalid email gets 400', async () => {
  const res = await fetch(`${base}/api/newsletter`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'nope' }) });
  assert.equal(res.status, 400);
  assert.ok((await res.json()).errors.email);
});

test('newsletter: subscribes once, then reports already subscribed', async () => {
  const send = () => fetch(`${base}/api/newsletter`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'Fan@Example.com' }) });
  assert.equal((await send()).status, 201);
  const again = await send();
  assert.equal(again.status, 200);
  assert.match((await again.json()).message, /already subscribed/);
});
