// Replies for demo astrologers. They are clearly labelled as automatic in the app, and they
// read the user's real birth chart so the answers point at actual placements.
import { SIGNS } from '../astro/constants.js';

const ORD = (n) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

function houseInfo(k, house) {
  const h = k.houses[house - 1];
  const lord = SIGNS[h.signIndex].lord;
  const lordPlanet = k.planets.find((p) => p.key === lord);
  return { sign: h.sign, lord, lordHouse: lordPlanet?.house, lordSign: lordPlanet?.sign, occupants: k.planets.filter((p) => p.house === house).map((p) => p.key) };
}

const TOPICS = [
  { key: 'marriage', house: 7, words: ['marriage', 'married', 'wife', 'husband', 'spouse', 'shaadi', 'partner', 'love', 'relationship', 'girlfriend', 'boyfriend', 'breakup', 'match'] },
  { key: 'career', house: 10, words: ['job', 'career', 'work', 'promotion', 'business', 'naukri', 'office', 'boss', 'startup', 'interview'] },
  { key: 'money', house: 2, words: ['money', 'finance', 'loan', 'debt', 'invest', 'wealth', 'paisa', 'income', 'salary', 'property'] },
  { key: 'health', house: 6, words: ['health', 'disease', 'ill', 'sick', 'stress', 'anxiety', 'sleep', 'pain'] },
  { key: 'education', house: 5, words: ['study', 'exam', 'education', 'college', 'result', 'student', 'degree'] },
  { key: 'foreign', house: 12, words: ['abroad', 'foreign', 'visa', 'travel', 'settle', 'usa', 'canada', 'uk', 'australia'] },
  { key: 'children', house: 5, words: ['child', 'children', 'baby', 'pregnan', 'kids', 'son', 'daughter'] },
];

const TOPIC_LINES = {
  marriage: (h) => `For relationships I look at your 7th house, which is ${h.sign}. Its lord ${h.lord} sits in your ${ORD(h.lordHouse)} house in ${h.lordSign}${h.occupants.length ? `, and ${h.occupants.join(' and ')} occupy the 7th itself` : ''}.`,
  career: (h) => `Your 10th house of career is ${h.sign}, ruled by ${h.lord}, placed in your ${ORD(h.lordHouse)} house (${h.lordSign}).${h.occupants.length ? ` ${h.occupants.join(' and ')} in the 10th give the career real drive.` : ''}`,
  money: (h) => `Wealth starts with the 2nd house, ${h.sign} in your chart. Its lord ${h.lord} is in the ${ORD(h.lordHouse)} house, which shows where your money tends to come from.`,
  health: (h) => `The 6th house of health is ${h.sign}, with ${h.lord} as its lord in your ${ORD(h.lordHouse)} house. Routine and rest matter more for you than quick fixes.`,
  education: (h) => `For learning I check the 5th house, ${h.sign}, whose lord ${h.lord} sits in your ${ORD(h.lordHouse)} house in ${h.lordSign}.`,
  foreign: (h) => `Foreign connections show through the 12th house, ${h.sign} for you, with ${h.lord} placed in the ${ORD(h.lordHouse)} house.`,
  children: (h) => `For children the 5th house is key: ${h.sign}, ruled by ${h.lord} in your ${ORD(h.lordHouse)} house.`,
};

const REMEDIES = {
  Sun: 'Offer water to the rising Sun and recite the Gayatri mantra in the morning.',
  Moon: 'Keep Mondays light, drink water from a silver glass and spend time near water.',
  Mars: 'Recite the Hanuman Chalisa on Tuesdays and channel energy into exercise.',
  Mercury: 'Donate green moong on Wednesdays and keep your promises in writing.',
  Jupiter: 'Respect teachers and elders, and donate yellow sweets on Thursdays.',
  Venus: 'Keep your surroundings clean and fragrant, and donate white sweets on Fridays.',
  Saturn: 'Serve the elderly or labourers on Saturdays and stay patient with delays.',
  Rahu: 'Avoid shortcuts, and feed birds or stray dogs regularly.',
  Ketu: 'Meditation and quiet spiritual practice will steady you.',
};

export function greeting(astrologerName, user, kundli) {
  const first = user.name.split(' ')[0];
  if (!kundli) {
    return `Namaste ${first}, I'm ${astrologerName}. To read your chart I'll need your date, time and place of birth. You can add them in your profile, or just ask your question and we'll start.`;
  }
  return `Namaste ${first}, I'm ${astrologerName}. I have your chart open: ${kundli.lagna.sign} lagna, Moon in ${kundli.moonSign.name}, ${kundli.nakshatra.name} nakshatra. What would you like to ask today?`;
}

export function reply(text, kundli) {
  const t = text.toLowerCase();
  if (/^(hi|hello|hey|namaste|namaskar|pranam)\b/.test(t) && t.length < 25) {
    return 'Namaste! Please share what is on your mind: career, marriage, money, health, or anything else.';
  }
  if (/thank|dhanyavad|shukriya/.test(t)) {
    return 'You are most welcome. May the planets support you. Feel free to ask anything else.';
  }
  if (!kundli) {
    return 'I can answer far more precisely with your birth details. Please add your date, time and place of birth in your profile and ask again. In general, stay patient this week and avoid hasty decisions.';
  }
  const topic = TOPICS.find((x) => x.words.some((w) => t.includes(w)));
  const { current, currentAntar } = kundli.dasha;
  const dashaLine = current
    ? `You are running ${current.lord} mahadasha${currentAntar ? ` with ${currentAntar.lord} antardasha until ${currentAntar.end}` : ''}.`
    : '';
  if (!topic) {
    return `${dashaLine} Your Moon in ${kundli.moonSign.name} makes you feel things deeply, so decisions taken calmly will work best. Could you tell me a little more about the area of life you're asking about?`.trim();
  }
  const h = houseInfo(kundli, topic.house);
  const timing = currentAntar && (currentAntar.lord === h.lord || h.occupants.includes(currentAntar.lord))
    ? ' The current antardasha directly activates this house, so expect movement in the coming months.'
    : current
      ? ` The strongest window opens when ${h.lord} periods or a supportive Jupiter transit come along.`
      : '';
  const manglik = topic.key === 'marriage' && kundli.manglik.status !== 'None'
    ? ` I also see a ${kundli.manglik.status.toLowerCase()} Mangal dosha, so match the charts carefully before deciding.`
    : '';
  const remedy = REMEDIES[h.lord] ? ` Remedy: ${REMEDIES[h.lord]}` : '';
  return `${TOPIC_LINES[topic.key](h)} ${dashaLine}${timing}${manglik}${remedy}`.replace(/\s+/g, ' ').trim();
}
