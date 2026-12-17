import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { openDb, DATA_DIR, tx } from './db.js';
import { hashPassword } from './auth.js';

// Fictional astrologers for the demo. Names and bios are invented.
const ASTROLOGERS = [
  { name: 'Acharya Devansh Mishra', headline: 'Vedic astrology and Vastu', skills: 'Vedic,Vastu,Prashna', languages: 'Hindi,English', exp: 14, price: 32, rating: 4.8, reviews: 2140, minutes: 98000, hue: 32,
    bio: 'Trained in Parashari Jyotish in Varanasi. I focus on clear, practical guidance for career and family decisions, with simple remedies you can follow.' },
  { name: 'Meera Iyer', headline: 'Tarot and relationship guidance', skills: 'Tarot,Numerology', languages: 'English,Tamil,Hindi', exp: 8, price: 22, rating: 4.7, reviews: 1320, minutes: 54000, hue: 300,
    bio: 'Intuitive tarot reader who helps with love, breakups and the questions you find hard to say out loud. Calm, honest and non-judgemental.' },
  { name: 'Pandit Raghav Joshi', headline: 'Kundli matching and marriage', skills: 'Vedic,KP,Kundli Matching', languages: 'Hindi,Gujarati', exp: 21, price: 45, rating: 4.9, reviews: 3890, minutes: 210000, hue: 12,
    bio: 'Two decades of matching horoscopes for families across Gujarat and Rajasthan. Specialist in Mangal dosha and timing of marriage.' },
  { name: 'Ananya Sen', headline: 'Numerology and name correction', skills: 'Numerology,Vedic', languages: 'English,Bengali,Hindi', exp: 6, price: 15, rating: 4.5, reviews: 640, minutes: 21000, hue: 190,
    bio: 'Numerologist helping with business names, baby names and lucky dates. I explain the numbers so you understand the advice.' },
  { name: 'Guruji Harpreet Singh', headline: 'Lal Kitab remedies', skills: 'Lal Kitab,Vedic', languages: 'Punjabi,Hindi', exp: 17, price: 28, rating: 4.6, reviews: 1710, minutes: 76000, hue: 48,
    bio: 'Lal Kitab practitioner known for low-cost, everyday remedies. Strong with finance, property and foreign settlement questions.' },
  { name: 'Dr. Kavya Reddy', headline: 'KP astrology and career timing', skills: 'KP,Vedic,Prashna', languages: 'Telugu,English,Hindi', exp: 11, price: 35, rating: 4.8, reviews: 980, minutes: 43000, hue: 160,
    bio: 'PhD in Sanskrit, practising Krishnamurti Paddhati for precise event timing: job changes, exams, results and travel.' },
  { name: 'Sameer Kulkarni', headline: 'Palmistry and face reading', skills: 'Palmistry,Face Reading', languages: 'Marathi,Hindi,English', exp: 9, price: 18, rating: 4.4, reviews: 520, minutes: 18500, hue: 220,
    bio: 'Reads palms from a photo of your hand. Friendly and direct, with a focus on personality and life path.' },
  { name: 'Jyotishi Lakshmi Nair', headline: 'Remedies, gemstones and puja', skills: 'Vedic,Gemstones,Puja', languages: 'Malayalam,English,Tamil', exp: 19, price: 40, rating: 4.9, reviews: 2600, minutes: 120000, hue: 340,
    bio: 'Kerala-style astrologer guiding on gemstones, temple remedies and muhurat for important beginnings.' },
  { name: 'Rohit Bhatt', headline: 'Vedic astrology for students', skills: 'Vedic,Numerology', languages: 'Hindi,English', exp: 4, price: 10, rating: 4.3, reviews: 210, minutes: 6200, hue: 260,
    bio: 'Young astrologer focused on education, exams and first jobs. Affordable and quick to explain your chart in plain words.' },
  { name: 'Sister Zoya', headline: 'Angel cards and healing', skills: 'Tarot,Angel Cards,Reiki', languages: 'English,Hindi,Urdu', exp: 7, price: 20, rating: 4.6, reviews: 450, minutes: 15000, hue: 280,
    bio: 'Energy healer and card reader for emotional clarity, anxiety and self-belief. Every session ends with a small daily practice.' },
];

const REVIEW_LINES = [
  [5, 'Very accurate and patient. Explained everything clearly.'],
  [5, 'Predictions about my job change came true. Thank you!'],
  [4, 'Good guidance, remedies are simple to follow.'],
  [5, 'Felt calm after the chat. Highly recommend.'],
  [4, 'Helpful, though I wanted a bit more time.'],
  [5, 'Matched our kundlis in detail. Very professional.'],
];
const REVIEWERS = ['Priya', 'Rahul', 'Sneha', 'Arjun', 'Neha', 'Vikram', 'Pooja', 'Karan'];

export function seed(db) {
  tx(db, () => {
    const insertAstro = db.prepare(`INSERT INTO astrologers (user_id, name, headline, bio, skills, languages, experience_years, price_per_min, rating, reviews_count, total_minutes, is_online, is_demo, hue)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const insertReview = db.prepare('INSERT INTO reviews (astrologer_id, author_name, rating, comment, created_at) VALUES (?,?,?,?,?)');
    ASTROLOGERS.forEach((a, i) => {
      const info = insertAstro.run(null, a.name, a.headline, a.bio, a.skills, a.languages, a.exp, a.price, a.rating, a.reviews, a.minutes, i === 6 ? 0 : 1, 1, a.hue);
      for (let r = 0; r < 3; r++) {
        const [rating, comment] = REVIEW_LINES[(i + r) % REVIEW_LINES.length];
        const d = new Date(Date.now() - (r + 1) * (i + 2) * 86400000).toISOString();
        insertReview.run(Number(info.lastInsertRowid), REVIEWERS[(i + r) % REVIEWERS.length], rating, comment, d);
      }
    });

    // A real astrologer login, so you can test both sides of a live chat.
    const astroUser = db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?, 'astrologer')")
      .run('Aarav Sharma', 'astrologer@taara.test', hashPassword('taara123'));
    insertAstro.run(Number(astroUser.lastInsertRowid), 'Aarav Sharma', 'Live astrologer (test account)', 'Sign in as astrologer@taara.test to answer chats from the astrologer dashboard.',
      'Vedic,Tarot', 'Hindi,English', 5, 12, 4.5, 0, 0, 1, 0, 200);

    // A demo customer with birth details and some wallet balance.
    const birth = { date: '1995-08-21', time: '07:45', place: 'Jaipur, India', cityId: 8, lat: 26.9124, lon: 75.7873, tz: 'Asia/Kolkata' };
    const demo = db.prepare('INSERT INTO users (name, email, password_hash, gender, birth_json, wallet_balance) VALUES (?,?,?,?,?,?)')
      .run('Demo User', 'demo@taara.test', hashPassword('taara123'), 'female', JSON.stringify(birth), 500);
    db.prepare("INSERT INTO transactions (user_id, type, amount, description, ref, balance_after) VALUES (?, 'credit', 500, 'Demo starting balance', 'seed', 500)").run(Number(demo.lastInsertRowid));
  });
}

export function seedIfEmpty(db) {
  if (db.prepare('SELECT COUNT(*) AS n FROM astrologers').get().n === 0) {
    seed(db);
    console.log('Seeded demo data. Logins: demo@taara.test / taara123 (user), astrologer@taara.test / taara123 (astrologer)');
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--reset')) {
    for (const f of ['taara.db', 'taara.db-wal', 'taara.db-shm']) fs.rmSync(path.join(DATA_DIR, f), { force: true });
  }
  const db = openDb();
  seedIfEmpty(db);
}
