import { tx } from '../db.js';
import { InsufficientBalanceError } from './wallet.js';
import * as bot from './demoBot.js';

export const MIN_MINUTES_TO_START = 5;
const REQUEST_TIMEOUT_MS = 60000;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function createChat({ db, hub, wallet, getKundli, minuteMs = 60000, botDelayMs = 2500 }) {
  const timers = new Map(); // sessionId -> { billing, timeout }

  const getSession = (id) => db.prepare('SELECT * FROM chat_sessions WHERE id = ?').get(id);
  const getAstrologer = (id) => db.prepare('SELECT * FROM astrologers WHERE id = ?').get(id);
  const getUser = (id) => db.prepare('SELECT id, name, birth_json FROM users WHERE id = ?').get(id);

  function publicSession(s) {
    const a = getAstrologer(s.astrologer_id);
    return {
      id: s.id,
      status: s.status,
      pricePerMin: s.price_per_min,
      minutesBilled: s.minutes_billed,
      amount: s.amount,
      endReason: s.end_reason,
      createdAt: s.created_at,
      startedAt: s.started_at,
      endedAt: s.ended_at,
      astrologer: { id: a.id, name: a.name, hue: a.hue, isDemo: !!a.is_demo },
      user: { id: s.user_id, name: getUser(s.user_id)?.name },
    };
  }

  function broadcastSession(s) {
    const payload = { type: 'session', session: publicSession(s) };
    hub.sendToUser(s.user_id, payload);
    const a = getAstrologer(s.astrologer_id);
    if (a.user_id) hub.sendToUser(a.user_id, payload);
  }

  function addMessage(sessionId, sender, text) {
    const info = db.prepare('INSERT INTO messages (session_id, sender, text) VALUES (?,?,?)').run(sessionId, sender, text);
    const message = db.prepare('SELECT id, session_id AS sessionId, sender, text, created_at AS createdAt FROM messages WHERE id = ?').get(info.lastInsertRowid);
    const s = getSession(sessionId);
    hub.sendToUser(s.user_id, { type: 'message', message });
    const a = getAstrologer(s.astrologer_id);
    if (a.user_id) hub.sendToUser(a.user_id, { type: 'message', message });
    return message;
  }

  function clearTimers(id) {
    const t = timers.get(id);
    if (!t) return;
    clearInterval(t.billing);
    clearTimeout(t.timeout);
    timers.delete(id);
  }

  /** Charge one minute. Returns false (and ends the chat) when the wallet can't cover it. */
  function billMinute(id) {
    const s = getSession(id);
    if (!s || s.status !== 'active') return false;
    const a = getAstrologer(s.astrologer_id);
    try {
      wallet.debit(s.user_id, s.price_per_min, `Chat with ${a.name} (minute ${s.minutes_billed + 1})`, `chat:${id}`);
    } catch (e) {
      if (e instanceof InsufficientBalanceError) {
        end(id, 'low_balance');
        return false;
      }
      throw e;
    }
    tx(db, () => {
      db.prepare('UPDATE chat_sessions SET minutes_billed = minutes_billed + 1, amount = amount + price_per_min WHERE id = ?').run(id);
      db.prepare('UPDATE astrologers SET earnings = earnings + ?, total_minutes = total_minutes + 1 WHERE id = ?').run(s.price_per_min, a.id);
    });
    const updated = getSession(id);
    if (wallet.getBalance(s.user_id) < s.price_per_min) {
      addMessage(id, 'system', 'Your wallet covers less than one more minute. Recharge to keep chatting.');
    }
    broadcastSession(updated);
    return true;
  }

  function start(userId, astrologerId) {
    const a = getAstrologer(astrologerId);
    if (!a) throw new HttpError(404, 'Astrologer not found');
    if (!a.is_online) throw new HttpError(409, `${a.name} is offline right now`);
    if (a.user_id === userId) throw new HttpError(400, 'You cannot chat with yourself');
    const open = db.prepare("SELECT id FROM chat_sessions WHERE user_id = ? AND status IN ('requested','active')").get(userId);
    if (open) {
      const err = new HttpError(409, 'You already have a chat in progress');
      err.sessionId = open.id;
      throw err;
    }
    const busy = db.prepare("SELECT id FROM chat_sessions WHERE astrologer_id = ? AND status = 'active'").get(astrologerId);
    if (busy && !a.is_demo) throw new HttpError(409, `${a.name} is busy in another chat`);
    const needed = a.price_per_min * MIN_MINUTES_TO_START;
    if (wallet.getBalance(userId) < needed) {
      const err = new HttpError(402, `You need at least ₹${needed} (${MIN_MINUTES_TO_START} minutes) to start this chat`);
      err.needed = needed;
      throw err;
    }
    const info = db.prepare("INSERT INTO chat_sessions (user_id, astrologer_id, status, price_per_min) VALUES (?,?, 'requested', ?)").run(userId, astrologerId, a.price_per_min);
    const id = Number(info.lastInsertRowid);
    const s = getSession(id);
    broadcastSession(s);
    if (a.is_demo || !a.user_id) {
      timers.set(id, { timeout: setTimeout(() => accept(id, null), Math.min(1500, botDelayMs)) });
    } else {
      hub.sendToUser(a.user_id, { type: 'request', session: publicSession(s) });
      timers.set(id, {
        timeout: setTimeout(() => {
          const cur = getSession(id);
          if (cur?.status === 'requested') finish(id, 'missed', 'Astrologer did not respond');
        }, REQUEST_TIMEOUT_MS),
      });
    }
    return publicSession(s);
  }

  function assertAstrologerOf(s, astrologerUserId) {
    const a = getAstrologer(s.astrologer_id);
    if (astrologerUserId !== null && a.user_id !== astrologerUserId) throw new HttpError(403, 'Not your chat');
    return a;
  }

  function accept(id, astrologerUserId) {
    const s = getSession(id);
    if (!s) throw new HttpError(404, 'Chat not found');
    const a = assertAstrologerOf(s, astrologerUserId);
    if (s.status !== 'requested') return publicSession(s);
    clearTimers(id);
    db.prepare("UPDATE chat_sessions SET status = 'active', started_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(id);
    addMessage(id, 'system', `Chat started. ₹${s.price_per_min}/min is charged from your wallet at the start of each minute.`);
    if (!billMinute(id)) return publicSession(getSession(id));
    timers.set(id, { billing: setInterval(() => billMinute(id), minuteMs) });
    if (a.is_demo) {
      const user = getUser(s.user_id);
      setTimeout(() => {
        if (getSession(id)?.status === 'active') addMessage(id, 'astrologer', bot.greeting(a.name, user, getKundli(s.user_id)));
      }, botDelayMs / 2);
    }
    return publicSession(getSession(id));
  }

  function finish(id, status, reason) {
    clearTimers(id);
    db.prepare("UPDATE chat_sessions SET status = ?, end_reason = ?, ended_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(status, reason, id);
    const s = getSession(id);
    broadcastSession(s);
    return publicSession(s);
  }

  function decline(id, astrologerUserId) {
    const s = getSession(id);
    if (!s) throw new HttpError(404, 'Chat not found');
    assertAstrologerOf(s, astrologerUserId);
    if (s.status !== 'requested') return publicSession(s);
    return finish(id, 'declined', 'Astrologer declined');
  }

  const REASONS = { user: 'Ended by you', astrologer: 'Ended by the astrologer', low_balance: 'Wallet balance ran out', restart: 'Server restarted' };

  function end(id, by) {
    const s = getSession(id);
    if (!s) throw new HttpError(404, 'Chat not found');
    if (s.status === 'ended' || s.status === 'declined' || s.status === 'missed') return publicSession(s);
    if (s.status === 'requested') return finish(id, 'missed', 'Cancelled before it started');
    addMessage(id, 'system', `Chat ended. ${REASONS[by] || ''}.`.replace(' .', '.'));
    return finish(id, 'ended', REASONS[by] || by);
  }

  function participantRole(s, userId) {
    if (s.user_id === userId) return 'user';
    if (getAstrologer(s.astrologer_id).user_id === userId) return 'astrologer';
    return null;
  }

  function sendMessage(userId, sessionId, text) {
    const s = getSession(sessionId);
    if (!s) throw new HttpError(404, 'Chat not found');
    const role = participantRole(s, userId);
    if (!role) throw new HttpError(403, 'Not your chat');
    if (s.status !== 'active') throw new HttpError(409, 'This chat is not active');
    const clean = String(text || '').trim().slice(0, 2000);
    if (!clean) throw new HttpError(400, 'Message is empty');
    const msg = addMessage(sessionId, role, clean);
    const a = getAstrologer(s.astrologer_id);
    if (role === 'user' && a.is_demo) {
      hub.sendToUser(s.user_id, { type: 'typing', sessionId });
      setTimeout(() => {
        if (getSession(sessionId)?.status === 'active') addMessage(sessionId, 'astrologer', bot.reply(clean, getKundli(s.user_id)));
      }, botDelayMs);
    } else {
      const other = role === 'user' ? a.user_id : s.user_id;
      if (other) hub.sendToUser(other, { type: 'typing', sessionId, done: true });
    }
    return msg;
  }

  function relayTyping(userId, sessionId) {
    const s = getSession(sessionId);
    if (!s || s.status !== 'active') return;
    const role = participantRole(s, userId);
    if (!role) return;
    const other = role === 'user' ? getAstrologer(s.astrologer_id).user_id : s.user_id;
    if (other) hub.sendToUser(other, { type: 'typing', sessionId });
  }

  /** Chats can't survive a restart because billing timers live in memory, so close them cleanly. */
  function closeStale() {
    const stale = db.prepare("SELECT id FROM chat_sessions WHERE status IN ('requested','active')").all();
    for (const { id } of stale) end(id, 'restart');
  }

  function getDetail(id, userId) {
    const s = getSession(id);
    if (!s) throw new HttpError(404, 'Chat not found');
    const role = participantRole(s, userId);
    if (!role) throw new HttpError(403, 'Not your chat');
    const messages = db.prepare('SELECT id, session_id AS sessionId, sender, text, created_at AS createdAt FROM messages WHERE session_id = ? ORDER BY id').all(id);
    const review = db.prepare('SELECT rating, comment FROM reviews WHERE session_id = ?').get(id) || null;
    const out = { ...publicSession(s), role, messages, review };
    if (role === 'astrologer') {
      const k = getKundli(s.user_id);
      const u = getUser(s.user_id);
      const birth = u.birth_json ? JSON.parse(u.birth_json) : null;
      out.client = { name: u.name, birth, chart: k ? { lagna: k.lagna.sign, moonSign: k.moonSign.name, nakshatra: k.nakshatra.name, dasha: k.dasha.current?.lord, antardasha: k.dasha.currentAntar?.lord, manglik: k.manglik.status } : null };
    }
    return out;
  }

  hub.on('message', (userId, d) => sendMessage(userId, Number(d.sessionId), d.text));
  hub.on('typing', (userId, d) => relayTyping(userId, Number(d.sessionId)));

  return { start, accept, decline, end, sendMessage, getDetail, publicSession, closeStale, billMinute, HttpError, stopAll: () => [...timers.keys()].forEach(clearTimers) };
}

export { HttpError };
