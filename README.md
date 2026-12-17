# Taara

Taara is an astrology consultation app. People get a Vedic birth chart (kundli), a daily horoscope by Moon sign, and live per-minute chat with astrologers paid from an in-app wallet. Astrologers get their own dashboard for taking chats and tracking earnings.

This is the first working version: a mobile-first web app with a Node.js API. Payments run in **test mode only**, so no real money moves.

## What's in it

**For customers**
- Sign up with email and password. New accounts get a ₹50 welcome credit.
- Birth details with a built-in city list (100 places across India and the diaspora, with time zones), so it works with no geocoding service.
- **Kundli**: sidereal (Lahiri) planet positions computed with [astronomy-engine](https://github.com/cosinekitty/astronomy), ascendant, whole-sign houses, a North Indian chart, nakshatra and pada, retrograde flags, Vimshottari mahadasha with antardashas, and a Mangal dosha check. You can also make a free kundli for someone else.
- **Daily horoscope** for all 12 signs (yesterday, today, tomorrow). Each day's reading follows the Moon's real transit house from the sign, with love, career, money and health scores, lucky number, colour and time, and a mantra.
- **Astrologers**: search, filter by skill and language, sort by rating, price or experience, profiles with reviews, and live online, busy or offline status.
- **Chat**: realtime over WebSockets, with typing indicators, a live timer, and minutes left at your balance. Billing is per minute from the wallet, starts only when the astrologer joins, needs 5 minutes of balance to begin, warns at the last minute, and ends the chat when the money runs out. After a chat you can leave a star rating.
- **Wallet**: recharge packs with bonus credit, a simulated checkout (success or failure), and a full transaction history.

**For astrologers**
- Dashboard with an online switch, instant incoming requests (accept or decline, expire after 60 seconds), live chats, today's and all-time earnings.
- The client's birth details and chart summary (lagna, Moon sign, nakshatra, current dasha, Mangal dosha) shown inside the chat.

**Demo astrologers**
Ten fictional astrologers are seeded. They accept chats automatically and answer from the customer's real chart (for example the 7th house and its lord for marriage questions, the 10th for career, plus the running dasha and a simple remedy). The app labels them as demo astrologers so nobody mistakes them for a person.

## Run it

Needs Node.js 22.5 or newer (it uses the built-in `node:sqlite`).

```bash
npm install
npm run dev
```

Open http://localhost:5173. The API runs on port 4000 and the Vite dev server proxies `/api` and `/ws` to it. The database is created and seeded on first start in `server/data/`.

Demo logins (password `taara123` for both):

| Role | Email |
| --- | --- |
| Customer with birth details and ₹500 | `demo@taara.test` |
| Live astrologer | `astrologer@taara.test` |

To try a live chat from both sides, sign in as the customer in one browser window and as the astrologer in a private window, then start a chat with **Aarav Sharma**.

Other commands:

```bash
npm test          # API and astrology tests
npm run seed      # wipe and reseed the local database
npm run build     # build the web app into web/dist
npm start         # serve the API and the built web app on port 4000
```

## Configuration

All optional, set as environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `TAARA_SECRET` | random, kept in `server/data/.secret` | Signing key for sign-in tokens. Set it in production. |
| `TAARA_DATA_DIR` | `server/data` | Where the SQLite database lives |
| `TAARA_MINUTE_MS` | `60000` | Length of a billing minute (shorten it to test billing quickly) |
| `TAARA_PAYMENT_PROVIDER` | `mock` | Payment provider |

## How it's built

```
server/            Node.js API (Express + ws + node:sqlite)
  src/astro/       kundli, horoscope, time zone and city logic
  src/services/    wallet, chat billing, realtime hub, demo astrologer replies
  src/payments/    payment providers (mock today)
  test/            node:test suite
web/               React 19 + Vite + React Router, plain CSS
  src/pages/       screens
  src/components/  shared UI, including the North Indian chart SVG
```

Money is stored in whole rupees. Every wallet change goes through one function that writes a transaction row with the balance after it, inside a database transaction, so the balance can never go negative.

### Adding a real payment gateway

`server/src/payments/mock.js` shows the two functions a provider needs: `createCheckout(order)` and `verify(order, payload)`. A Razorpay or similar provider would create the gateway order in the first, verify the payment signature in the second, and be registered in `payments/index.js`. Keep keys in environment variables, never in the repo.

## Notes

- Chat billing timers live in memory, so chats that are open when the server restarts are closed cleanly at the next start.
- Astrology offers guidance, not certainty. The app says so on the profile screen.
