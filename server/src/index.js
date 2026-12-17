import http from 'node:http';
import { openDb } from './db.js';
import { createHub } from './services/hub.js';
import { createApp } from './app.js';
import { seedIfEmpty } from './seed.js';

const PORT = Number(process.env.PORT || 4000);
const db = openDb();
seedIfEmpty(db);
const hub = createHub();
const { app, chat } = createApp({ db, hub, minuteMs: Number(process.env.TAARA_MINUTE_MS || 60000) });
chat.closeStale();

const server = http.createServer(app);
hub.attach(server);
server.listen(PORT, () => console.log(`Taara API listening on http://localhost:${PORT}`));

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    chat.stopAll();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1000).unref();
  });
}
