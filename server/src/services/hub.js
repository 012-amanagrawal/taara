import { WebSocketServer } from 'ws';
import { readToken } from '../auth.js';

/** Tracks open WebSocket connections per user and routes realtime events. */
export function createHub() {
  const sockets = new Map(); // userId -> Set<WebSocket>
  const handlers = new Map(); // event type -> fn(userId, data)

  function sendToUser(userId, event) {
    const set = sockets.get(userId);
    if (!set) return;
    const msg = JSON.stringify(event);
    for (const ws of set) if (ws.readyState === 1) ws.send(msg);
  }

  function attach(server) {
    const wss = new WebSocketServer({ server, path: '/ws' });
    wss.on('connection', (ws, req) => {
      const url = new URL(req.url, 'http://localhost');
      const userId = readToken(url.searchParams.get('token'));
      if (!userId) return ws.close(4401, 'unauthorized');
      if (!sockets.has(userId)) sockets.set(userId, new Set());
      sockets.get(userId).add(ws);
      ws.isAlive = true;
      ws.on('pong', () => { ws.isAlive = true; });
      ws.on('message', (raw) => {
        let data;
        try { data = JSON.parse(raw); } catch { return; }
        const fn = handlers.get(data?.type);
        if (!fn) return;
        try { fn(userId, data); } catch (e) { ws.send(JSON.stringify({ type: 'error', message: e.message })); }
      });
      ws.on('close', () => {
        sockets.get(userId)?.delete(ws);
        if (sockets.get(userId)?.size === 0) sockets.delete(userId);
      });
      ws.send(JSON.stringify({ type: 'hello' }));
    });
    const ping = setInterval(() => {
      for (const ws of wss.clients) {
        if (!ws.isAlive) { ws.terminate(); continue; }
        ws.isAlive = false;
        ws.ping();
      }
    }, 30000);
    wss.on('close', () => clearInterval(ping));
    return wss;
  }

  return {
    attach,
    sendToUser,
    isOnline: (userId) => sockets.has(userId),
    on: (type, fn) => handlers.set(type, fn),
  };
}
