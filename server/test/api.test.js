import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'taara-test-'));
process.env.TAARA_DATA_DIR = dir;
const { openDb } = await import('../src/db.js');
const { seed } = await import('../src/seed.js');
const { createApp } = await import('../src/app.js');
const { computeKundli } = await import('../src/astro/kundli.js');

const events = [];
const hub = { sendToUser: (uid, e) => events.push({ uid, e }), on: () => {}, isOnline: () => false };
const db = openDb(':memory:');
seed(db);
const { app, chat } = createApp({ db, hub, minuteMs: 80, botDelayMs: 20 });
let server, base;

before(async () => {
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => { chat.stopAll(); server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

async function api(method, url, body, token) {
  const res = await fetch(base + url, {
    method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('kundli matches known placements', () => {
  // 15 May 1990, 10:30 IST, New Delhi: Sun at the start of sidereal Taurus, Mercury retrograde.
  const k = computeKundli({ date: '1990-05-15', time: '10:30', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' });
  assert.equal(k.birthUtc, '1990-05-15T05:00:00.000Z');
  assert.equal(k.planets.find((p) => p.key === 'Sun').sign, 'Taurus');
  assert.equal(k.planets.find((p) => p.key === 'Mercury').retrograde, true);
  assert.equal(k.lagna.sign, 'Cancer');
  assert.equal(k.dasha.periods.length, 10);
});

test('sign-up gives a welcome bonus and validates input', async () => {
  const bad = await api('POST', '/api/auth/signup', { name: 'A', email: 'x', password: '1' });
  assert.equal(bad.status, 400);
  const ok = await api('POST', '/api/auth/signup', { name: 'Test Person', email: 't@example.com', password: 'secret1' });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.user.walletBalance, 50);
  const dup = await api('POST', '/api/auth/signup', { name: 'Test Person', email: 't@example.com', password: 'secret1' });
  assert.equal(dup.status, 409);
});

test('mock recharge credits amount plus bonus, failed payment adds nothing', async () => {
  const { body } = await api('POST', '/api/auth/login', { email: 't@example.com', password: 'secret1' });
  const order = await api('POST', '/api/wallet/orders', { amount: 500 }, body.token);
  const failed = await api('POST', `/api/wallet/orders/${order.body.order.id}/confirm`, { outcome: 'failure' }, body.token);
  assert.equal(failed.status, 402);
  const order2 = await api('POST', '/api/wallet/orders', { amount: 500 }, body.token);
  const paid = await api('POST', `/api/wallet/orders/${order2.body.order.id}/confirm`, { outcome: 'success' }, body.token);
  assert.equal(paid.body.balance, 600);
  const again = await api('POST', `/api/wallet/orders/${order2.body.order.id}/confirm`, { outcome: 'success' }, body.token);
  assert.equal(again.status, 409);
});

test('chat with a demo astrologer bills per minute and ends when the wallet runs out', async () => {
  const signup = await api('POST', '/api/auth/signup', { name: 'Low Balance', email: 'low@example.com', password: 'secret1' });
  const token = signup.body.token;
  // Rohit Bhatt charges ₹10/min, so the ₹50 welcome bonus covers exactly 5 minutes.
  const astro = (await api('GET', '/api/astrologers?sort=price_low')).body.astrologers.find((a) => a.pricePerMin === 10 && a.isDemo);
  const started = await api('POST', '/api/chat/sessions', { astrologerId: astro.id }, token);
  assert.equal(started.status, 201);
  const second = await api('POST', '/api/chat/sessions', { astrologerId: astro.id }, token);
  assert.equal(second.status, 409);
  await sleep(1700); // auto-accept, then 5 billed "minutes" of 80 ms
  const detail = await api('GET', `/api/chat/sessions/${started.body.session.id}`, null, token);
  assert.equal(detail.body.session.status, 'ended');
  assert.equal(detail.body.session.minutesBilled, 5);
  assert.equal(detail.body.session.endReason, 'Wallet balance ran out');
  const me = await api('GET', '/api/me', null, token);
  assert.equal(me.body.user.walletBalance, 0);
  const review = await api('POST', `/api/chat/sessions/${started.body.session.id}/review`, { rating: 5, comment: 'Great' }, token);
  assert.equal(review.status, 201);
});

test('a chat needs five minutes of balance to start', async () => {
  const { body } = await api('POST', '/api/auth/login', { email: 'low@example.com', password: 'secret1' });
  const astro = (await api('GET', '/api/astrologers')).body.astrologers.find((a) => a.status === 'online');
  const res = await api('POST', '/api/chat/sessions', { astrologerId: astro.id }, body.token);
  assert.equal(res.status, 402);
});

test('demo astrologer answers from the chart', async () => {
  const { body } = await api('POST', '/api/auth/login', { email: 'demo@taara.test', password: 'taara123' });
  const astro = (await api('GET', '/api/astrologers')).body.astrologers.find((a) => a.isDemo && a.status === 'online');
  const s = await api('POST', '/api/chat/sessions', { astrologerId: astro.id }, body.token);
  await sleep(150);
  await api('POST', `/api/chat/sessions/${s.body.session.id}/messages`, { text: 'When will I get married?' }, body.token);
  await sleep(120);
  const detail = await api('GET', `/api/chat/sessions/${s.body.session.id}`, null, body.token);
  const answer = detail.body.session.messages.filter((m) => m.sender === 'astrologer').at(-1);
  assert.match(answer.text, /7th house/);
  await api('POST', `/api/chat/sessions/${s.body.session.id}/end`, null, body.token);
});

test('horoscope is stable for a date', async () => {
  const a = await api('GET', '/api/horoscope/leo?date=2026-01-01');
  const b = await api('GET', '/api/horoscope/leo?date=2026-01-01');
  assert.deepEqual(a.body, b.body);
  assert.equal(a.body.horoscope.sections.length, 4);
});
