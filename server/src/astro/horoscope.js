import { SIGNS } from './constants.js';
import { moonTransitSign } from './kundli.js';

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

// Themes for the house the Moon transits, counted from the reader's sign (Chandra gochar).
const TRANSIT = {
  1: { theme: 'self and fresh energy', base: 4, overview: 'The Moon moves through your own sign, putting your needs and moods in the spotlight. You feel things strongly today, so lead with what you truly want.' },
  2: { theme: 'family, savings and speech', base: 3, overview: 'Attention turns to money and the people at home. Words carry extra weight now, so speak kindly and think twice before a big purchase.' },
  3: { theme: 'courage and conversations', base: 4, overview: 'A bold, talkative day. Short trips, messages and siblings feature, and you have the nerve to start something you have been putting off.' },
  4: { theme: 'home and inner peace', base: 3, overview: 'You crave comfort and familiar faces. Time at home, with your mother or in a calm space restores you more than any outing would.' },
  5: { theme: 'creativity, romance and learning', base: 5, overview: 'Playful energy runs high. Romance, children, study and creative work all benefit from the light mood the Moon brings.' },
  6: { theme: 'work, routines and health', base: 3, overview: 'A practical day for clearing tasks and fixing habits. Small health routines pay off, and you can outwork any competition.' },
  7: { theme: 'partnerships', base: 4, overview: 'Others take centre stage. Partners, clients and close friends shape your day, and cooperation gets you further than going alone.' },
  8: { theme: 'change and caution', base: 2, overview: 'Emotions run deep and plans may shift without warning. Move carefully with money and avoid risky decisions until the mood passes.' },
  9: { theme: 'luck, guidance and faith', base: 5, overview: 'Fortune leans your way. Advice from a mentor, a spiritual practice or a plan for travel can open a door you did not expect.' },
  10: { theme: 'career and reputation', base: 4, overview: 'Your public life is lit up. Seniors notice your effort, so this is a good day to present work or ask for what you have earned.' },
  11: { theme: 'gains and friendships', base: 5, overview: 'A rewarding day. Friends, networks and long-held wishes come together, and an expected gain could arrive.' },
  12: { theme: 'rest and letting go', base: 2, overview: 'Energy dips as the Moon passes your twelfth house. Rest, prayer or quiet time serves you better than pushing, and watch your spending.' },
};

const LOVE = [
  'A heartfelt conversation clears an old misunderstanding.',
  'Singles may meet someone through a friend or a group activity.',
  'Plan something small and thoughtful for your partner; it will be remembered.',
  'Give your partner space today and the closeness returns on its own.',
  'An honest compliment goes a long way in your relationship.',
  'Old memories surface; share them rather than keeping them to yourself.',
  'Avoid testing your partner\'s patience over small things.',
  'Family may have opinions about your love life; listen, then decide for yourself.',
];
const CAREER = [
  'A pending task finally moves forward with a little push.',
  'Collaborate rather than compete; a colleague holds the missing piece.',
  'Document your work carefully; details matter more than usual.',
  'A new idea gets a good reception if you present it simply.',
  'Hold off on signing anything important until you have read it twice.',
  'Your discipline impresses someone senior.',
  'Networking brings a useful lead for the future.',
  'Focus on one big task instead of juggling many small ones.',
];
const MONEY = [
  'Steady day for finances; stick to your budget.',
  'A small unexpected expense is likely, so keep a buffer.',
  'Good day to review investments, but avoid impulsive trades.',
  'Money owed to you may come back.',
  'Spend on experiences rather than things today.',
  'A family member may need financial help; give what you comfortably can.',
];
const HEALTH = [
  'Hydrate well and keep meals light.',
  'A short walk in the evening resets your mood.',
  'Watch for tension in the neck and shoulders; stretch often.',
  'Sleep early tonight; your body needs the recovery.',
  'Pranayama or slow breathing calms a restless mind.',
  'Energy is good; use it for exercise you enjoy.',
];
const COLORS = ['Saffron', 'Royal Blue', 'Emerald Green', 'White', 'Maroon', 'Yellow', 'Silver', 'Orange', 'Turquoise', 'Pink', 'Lavender', 'Cream'];
const TIMES = ['6 AM – 8 AM', '8 AM – 10 AM', '10 AM – 12 PM', '12 PM – 2 PM', '2 PM – 4 PM', '4 PM – 6 PM', '6 PM – 8 PM'];
const MANTRAS = {
  Sun: 'Om Suryaya Namah', Moon: 'Om Chandraya Namah', Mars: 'Om Mangalaya Namah', Mercury: 'Om Budhaya Namah',
  Jupiter: 'Om Gurave Namah', Venus: 'Om Shukraya Namah', Saturn: 'Om Shanaye Namah',
};

const clamp = (n) => Math.max(1, Math.min(5, n));

/** Daily horoscope for one sign on one date (YYYY-MM-DD). Deterministic, so every user sees the same text for the day. */
export function dailyHoroscope(signKey, date) {
  const signIndex = SIGNS.findIndex((s) => s.key === signKey);
  if (signIndex < 0) throw new Error('Unknown sign');
  const sign = SIGNS[signIndex];
  // Moon position at local noon in India for the given date.
  const moonSign = moonTransitSign(new Date(`${date}T06:30:00Z`));
  const house = ((moonSign - signIndex + 12) % 12) + 1;
  const t = TRANSIT[house];
  const r = rng(hash(`${signKey}:${date}`));
  const jitter = () => Math.round(r() * 2 - 1);
  return {
    sign: sign.key,
    signName: sign.name,
    symbol: sign.symbol,
    date,
    moonTransit: { sign: SIGNS[moonSign].name, house, theme: t.theme },
    overview: t.overview,
    sections: [
      { key: 'love', title: 'Love', text: pick(r, LOVE), score: clamp(t.base + jitter()) },
      { key: 'career', title: 'Career', text: pick(r, CAREER), score: clamp(t.base + jitter()) },
      { key: 'money', title: 'Money', text: pick(r, MONEY), score: clamp(t.base + jitter()) },
      { key: 'health', title: 'Health', text: pick(r, HEALTH), score: clamp(t.base + jitter()) },
    ],
    lucky: { number: 1 + Math.floor(r() * 9), color: pick(r, COLORS), time: pick(r, TIMES) },
    mantra: MANTRAS[sign.lord],
    score: t.base,
  };
}
