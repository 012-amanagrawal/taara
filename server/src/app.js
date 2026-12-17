import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword, verifyPassword, issueToken, readToken } from './auth.js';
import { computeKundli, antardashas } from './astro/kundli.js';
import { dailyHoroscope } from './astro/horoscope.js';
import { SIGNS } from './astro/constants.js';
import { CITIES, searchCities } from './astro/cities.js';
import { todayInZone } from './astro/time.js';
import { createWallet, RECHARGE_PACKS, WELCOME_BONUS } from './services/wallet.js';
import { createChat, MIN_MINUTES_TO_START, HttpError } from './services/chat.js';
import { getPaymentProvider } from './payments/index.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createApp({ db, hub, minuteMs, botDelayMs } = {}) {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  const wallet = createWallet(db, hub);
  const kundliCache = new Map();
  function getKundli(userId) {
    const row = db.prepare('SELECT birth_json FROM users WHERE id = ?').get(userId);
    if (!row?.birth_json) return null;
    if (!kundliCache.has(row.birth_json)) kundliCache.set(row.birth_json, computeKundli(JSON.parse(row.birth_json)));
    return kundliCache.get(row.birth_json);
  }
  const chat = createChat({ db, hub, wallet, getKundli, minuteMs, botDelayMs });
  const payments = getPaymentProvider();

  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  const fail = (status, message) => { throw new HttpError(status, message); };

  function publicUser(u) {
    const birth = u.birth_json ? JSON.parse(u.birth_json) : null;
    const k = birth ? getKundli(u.id) : null;
    const astro = u.role === 'astrologer' ? db.prepare('SELECT id FROM astrologers WHERE user_id = ?').get(u.id) : null;
    return {
      id: u.id, name: u.name, email: u.email, role: u.role, gender: u.gender, walletBalance: u.wallet_balance,
      birth, astrologerId: astro?.id ?? null,
      signs: k ? { moon: k.moonSign, sun: k.sunSign, lagna: k.lagna.sign, nakshatra: k.nakshatra.name } : null,
    };
  }

  function auth(req, _res, next) {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const uid = readToken(token);
    const user = uid && db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
    if (!user) return next(new HttpError(401, 'Please sign in'));
    req.user = user;
    next();
  }
  const astrologerOnly = (req, _res, next) => (req.user.role === 'astrologer' ? next() : next(new HttpError(403, 'Astrologer account required')));

  // ---------- Auth ----------
  app.post('/api/auth/signup', wrap((req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (name.length < 2) fail(400, 'Please enter your name');
    if (!EMAIL_RE.test(email)) fail(400, 'Please enter a valid email');
    if (password.length < 6) fail(400, 'Password must be at least 6 characters');
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) fail(409, 'An account with this email already exists');
    const info = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?,?,?)').run(name, email, hashPassword(password));
    const id = Number(info.lastInsertRowid);
    wallet.credit(id, WELCOME_BONUS, 'Welcome bonus', 'welcome');
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    res.status(201).json({ token: issueToken(id), user: publicUser(user) });
  }));

  app.post('/api/auth/login', wrap((req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !verifyPassword(String(req.body.password || ''), user.password_hash)) fail(401, 'Email or password is incorrect');
    res.json({ token: issueToken(user.id), user: publicUser(user) });
  }));

  app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

  app.put('/api/me/birth', auth, wrap((req, res) => {
    const { date, time, cityId, gender, name } = req.body;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) fail(400, 'Please enter your date of birth');
    if (!/^\d{2}:\d{2}$/.test(time || '')) fail(400, 'Please enter your time of birth');
    const city = CITIES[Number(cityId)];
    if (!city) fail(400, 'Please choose your place of birth');
    const birth = { date, time, place: `${city.name}, ${city.country}`, cityId: city.id, lat: city.lat, lon: city.lon, tz: city.tz };
    computeKundli(birth); // validate
    db.prepare('UPDATE users SET birth_json = ?, gender = COALESCE(?, gender), name = COALESCE(?, name) WHERE id = ?')
      .run(JSON.stringify(birth), gender || null, name?.trim() || null, req.user.id);
    res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
  }));

  // ---------- Astrology ----------
  app.get('/api/cities', (req, res) => res.json({ cities: searchCities(req.query.q) }));
  app.get('/api/signs', (_req, res) => res.json({ signs: SIGNS }));

  app.get('/api/kundli/me', auth, (req, res) => {
    const k = getKundli(req.user.id);
    if (!k) return res.status(404).json({ error: 'Add your birth details to see your kundli' });
    res.json({ kundli: k, birth: JSON.parse(req.user.birth_json), name: req.user.name });
  });

  app.post('/api/kundli', wrap((req, res) => {
    const { date, time, cityId } = req.body;
    const city = CITIES[Number(cityId)];
    if (!city || !/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}$/.test(time || '')) fail(400, 'Date, time and place of birth are required');
    const birth = { date, time, place: `${city.name}, ${city.country}`, lat: city.lat, lon: city.lon, tz: city.tz };
    res.json({ kundli: computeKundli(birth), birth, name: String(req.body.name || '').slice(0, 60) });
  }));

  app.get('/api/kundli/antardasha', (req, res) => {
    const { lord, start, end } = req.query;
    res.json({ periods: antardashas({ lord, start, end }) });
  });

  app.get('/api/horoscope/:sign', wrap((req, res) => {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : todayInZone();
    if (!SIGNS.some((s) => s.key === req.params.sign)) fail(404, 'Unknown sign');
    res.json({ horoscope: dailyHoroscope(req.params.sign, date) });
  }));

  // ---------- Astrologers ----------
  function publicAstrologer(a) {
    const busy = db.prepare("SELECT 1 FROM chat_sessions WHERE astrologer_id = ? AND status = 'active'").get(a.id);
    return {
      id: a.id, name: a.name, headline: a.headline, bio: a.bio,
      skills: a.skills.split(','), languages: a.languages.split(','),
      experienceYears: a.experience_years, pricePerMin: a.price_per_min,
      rating: Math.round(a.rating * 10) / 10, reviewsCount: a.reviews_count, totalMinutes: a.total_minutes,
      status: !a.is_online ? 'offline' : busy && !a.is_demo ? 'busy' : 'online',
      isDemo: !!a.is_demo, hue: a.hue,
    };
  }

  app.get('/api/astrologers', (req, res) => {
    let list = db.prepare('SELECT * FROM astrologers').all().map(publicAstrologer);
    const { skill, language, q, sort } = req.query;
    if (skill) list = list.filter((a) => a.skills.includes(skill));
    if (language) list = list.filter((a) => a.languages.includes(language));
    if (q) list = list.filter((a) => `${a.name} ${a.headline} ${a.skills.join(' ')}`.toLowerCase().includes(String(q).toLowerCase()));
    const order = { online: 0, busy: 1, offline: 2 };
    const sorters = {
      price_low: (a, b) => a.pricePerMin - b.pricePerMin,
      price_high: (a, b) => b.pricePerMin - a.pricePerMin,
      rating: (a, b) => b.rating - a.rating,
      experience: (a, b) => b.experienceYears - a.experienceYears,
    };
    list.sort((a, b) => order[a.status] - order[b.status] || (sorters[sort] || sorters.rating)(a, b));
    const all = db.prepare('SELECT skills, languages FROM astrologers').all();
    const uniq = (key) => [...new Set(all.flatMap((r) => r[key].split(',')))].sort();
    res.json({ astrologers: list, filters: { skills: uniq('skills'), languages: uniq('languages') } });
  });

  app.get('/api/astrologers/:id', wrap((req, res) => {
    const a = db.prepare('SELECT * FROM astrologers WHERE id = ?').get(Number(req.params.id));
    if (!a) fail(404, 'Astrologer not found');
    const reviews = db.prepare('SELECT author_name AS author, rating, comment, created_at AS createdAt FROM reviews WHERE astrologer_id = ? ORDER BY id DESC LIMIT 20').all(a.id);
    res.json({ astrologer: publicAstrologer(a), reviews, minMinutes: MIN_MINUTES_TO_START });
  }));

  // ---------- Chat ----------
  app.post('/api/chat/sessions', auth, wrap((req, res) => {
    res.status(201).json({ session: chat.start(req.user.id, Number(req.body.astrologerId)) });
  }));

  app.get('/api/chat/sessions', auth, (req, res) => {
    const rows = req.user.role === 'astrologer'
      ? db.prepare('SELECT s.* FROM chat_sessions s JOIN astrologers a ON a.id = s.astrologer_id WHERE a.user_id = ? ORDER BY s.id DESC LIMIT 50').all(req.user.id)
      : db.prepare('SELECT * FROM chat_sessions WHERE user_id = ? ORDER BY id DESC LIMIT 50').all(req.user.id);
    res.json({
      sessions: rows.map((s) => {
        const last = db.prepare("SELECT text FROM messages WHERE session_id = ? AND sender != 'system' ORDER BY id DESC LIMIT 1").get(s.id);
        return { ...chat.publicSession(s), lastMessage: last?.text ?? null };
      }),
    });
  });

  app.get('/api/chat/sessions/:id', auth, wrap((req, res) => res.json({ session: chat.getDetail(Number(req.params.id), req.user.id) })));

  app.post('/api/chat/sessions/:id/messages', auth, wrap((req, res) => {
    res.status(201).json({ message: chat.sendMessage(req.user.id, Number(req.params.id), req.body.text) });
  }));

  app.post('/api/chat/sessions/:id/end', auth, wrap((req, res) => {
    const detail = chat.getDetail(Number(req.params.id), req.user.id);
    res.json({ session: chat.end(detail.id, detail.role) });
  }));

  app.post('/api/chat/sessions/:id/accept', auth, astrologerOnly, wrap((req, res) => res.json({ session: chat.accept(Number(req.params.id), req.user.id) })));
  app.post('/api/chat/sessions/:id/decline', auth, astrologerOnly, wrap((req, res) => res.json({ session: chat.decline(Number(req.params.id), req.user.id) })));

  app.post('/api/chat/sessions/:id/review', auth, wrap((req, res) => {
    const s = db.prepare('SELECT * FROM chat_sessions WHERE id = ? AND user_id = ?').get(Number(req.params.id), req.user.id);
    if (!s) fail(404, 'Chat not found');
    if (s.status !== 'ended' || s.minutes_billed < 1) fail(409, 'You can review a chat once it has ended');
    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail(400, 'Rating must be 1 to 5');
    if (db.prepare('SELECT 1 FROM reviews WHERE session_id = ?').get(s.id)) fail(409, 'You already reviewed this chat');
    const comment = String(req.body.comment || '').trim().slice(0, 500) || null;
    db.prepare('INSERT INTO reviews (user_id, astrologer_id, session_id, author_name, rating, comment) VALUES (?,?,?,?,?,?)')
      .run(req.user.id, s.astrologer_id, s.id, req.user.name.split(' ')[0], rating, comment);
    db.prepare('UPDATE astrologers SET rating = (rating * reviews_count + ?) / (reviews_count + 1), reviews_count = reviews_count + 1 WHERE id = ?').run(rating, s.astrologer_id);
    res.status(201).json({ ok: true });
  }));

  // ---------- Wallet ----------
  app.get('/api/wallet', auth, (req, res) => {
    res.json({ balance: wallet.getBalance(req.user.id), transactions: wallet.transactions(req.user.id), packs: RECHARGE_PACKS, testMode: payments.testMode });
  });

  app.post('/api/wallet/orders', auth, wrap((req, res) => {
    const pack = RECHARGE_PACKS.find((p) => p.amount === Number(req.body.amount));
    if (!pack) fail(400, 'Please choose a recharge amount');
    const order = { id: `ord_${crypto.randomBytes(8).toString('hex')}`, amount: pack.amount, bonus: pack.bonus };
    db.prepare("INSERT INTO payment_orders (id, user_id, amount, bonus, provider, status) VALUES (?,?,?,?,?, 'created')").run(order.id, req.user.id, order.amount, order.bonus, payments.name);
    res.status(201).json({ order, checkout: payments.createCheckout(order) });
  }));

  app.post('/api/wallet/orders/:id/confirm', auth, wrap((req, res) => {
    const order = db.prepare('SELECT * FROM payment_orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!order) fail(404, 'Order not found');
    if (order.status !== 'created') fail(409, 'This order is already settled');
    const paid = payments.verify(order, req.body);
    db.prepare('UPDATE payment_orders SET status = ? WHERE id = ?').run(paid ? 'paid' : 'failed', order.id);
    if (!paid) return res.status(402).json({ error: 'Payment failed. No money was added.', status: 'failed' });
    wallet.credit(req.user.id, order.amount, `Wallet recharge${payments.testMode ? ' (test mode)' : ''}`, order.id);
    if (order.bonus) wallet.credit(req.user.id, order.bonus, `Bonus on ₹${order.amount} recharge`, order.id);
    res.json({ status: 'paid', balance: wallet.getBalance(req.user.id) });
  }));

  // ---------- Astrologer dashboard ----------
  app.get('/api/astro/dashboard', auth, astrologerOnly, (req, res) => {
    const a = db.prepare('SELECT * FROM astrologers WHERE user_id = ?').get(req.user.id);
    const sessions = db.prepare('SELECT * FROM chat_sessions WHERE astrologer_id = ? ORDER BY id DESC LIMIT 30').all(a.id).map(chat.publicSession);
    const today = db.prepare("SELECT COALESCE(SUM(amount),0) AS amt, COUNT(*) AS n FROM chat_sessions WHERE astrologer_id = ? AND date(created_at) = date('now')").get(a.id);
    res.json({
      astrologer: publicAstrologer(a), earnings: a.earnings, today: { amount: today.amt, chats: today.n },
      requests: sessions.filter((s) => s.status === 'requested'),
      active: sessions.filter((s) => s.status === 'active'),
      recent: sessions.filter((s) => !['requested', 'active'].includes(s.status)).slice(0, 15),
    });
  });

  app.put('/api/astro/status', auth, astrologerOnly, (req, res) => {
    db.prepare('UPDATE astrologers SET is_online = ? WHERE user_id = ?').run(req.body.online ? 1 : 0, req.user.id);
    res.json({ online: !!req.body.online });
  });

  // ---------- Static web app (production) ----------
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^(?!\/api|\/ws).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong' : err.message, ...(err.needed ? { needed: err.needed } : {}), ...(err.sessionId ? { sessionId: err.sessionId } : {}) });
  });

  return { app, chat, wallet };
}
