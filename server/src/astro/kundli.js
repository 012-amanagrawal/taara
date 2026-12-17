import * as A from 'astronomy-engine';
import { SIGNS, NAKSHATRAS, DASHA_SEQUENCE, PLANETS, LAHIRI_J2000 } from './constants.js';
import { localToUtc } from './time.js';

const norm = (deg) => ((deg % 360) + 360) % 360;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

const BODY = {
  Sun: A.Body.Sun, Moon: A.Body.Moon, Mars: A.Body.Mars, Mercury: A.Body.Mercury,
  Jupiter: A.Body.Jupiter, Venus: A.Body.Venus, Saturn: A.Body.Saturn,
};

function yearsSinceJ2000(date) {
  return (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * 86400000);
}

/** Lahiri ayanamsa for a date (linear precession model, accurate to well under a minute of arc for 1900-2100). */
export function ayanamsa(date) {
  return LAHIRI_J2000 + (50.2879 / 3600) * yearsSinceJ2000(date);
}

/**
 * Sidereal longitude of a body. Longitudes from astronomy-engine are referred to the J2000 ecliptic,
 * so subtracting the J2000 ayanamsa gives the sidereal (nirayana) longitude directly: the precession
 * terms of "tropical of date" and "ayanamsa of date" cancel.
 */
function siderealLongitude(name, date) {
  const t = A.MakeTime(date);
  const vec = A.GeoVector(BODY[name], t, true);
  return norm(A.Ecliptic(vec).elon - LAHIRI_J2000);
}

function meanRahu(date) {
  const T = yearsSinceJ2000(date) / 100;
  const tropical = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T;
  return norm(tropical - ayanamsa(date));
}

function ascendant(date, lat, lon) {
  const t = A.MakeTime(date);
  const lst = norm(A.SiderealTime(t) * 15 + lon);
  const T = yearsSinceJ2000(date) / 100;
  const eps = rad(23.4392911 - 0.0130042 * T);
  const ramc = rad(lst);
  const asc = deg(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(rad(lat)) * Math.sin(eps))));
  return norm(asc - ayanamsa(date));
}

export function signOf(lon) {
  return Math.floor(norm(lon) / 30);
}

export function nakshatraOf(lon) {
  const span = 360 / 27;
  const idx = Math.floor(norm(lon) / span);
  const pada = Math.floor((norm(lon) % span) / (span / 4)) + 1;
  return { index: idx, name: NAKSHATRAS[idx], pada, lord: DASHA_SEQUENCE[idx % 9][0] };
}

export function formatDms(lon) {
  const inSign = norm(lon) % 30;
  const d = Math.floor(inSign);
  const m = Math.floor((inSign - d) * 60);
  return `${d}°${String(m).padStart(2, '0')}'`;
}

function planetPositions(date) {
  const out = {};
  const later = new Date(date.getTime() + 86400000);
  for (const name of Object.keys(BODY)) {
    const lon = siderealLongitude(name, date);
    const next = siderealLongitude(name, later);
    let delta = next - lon;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    out[name] = { lon, retrograde: name !== 'Sun' && name !== 'Moon' && delta < 0 };
  }
  const rahu = meanRahu(date);
  out.Rahu = { lon: rahu, retrograde: true };
  out.Ketu = { lon: norm(rahu + 180), retrograde: true };
  return out;
}

function vimshottari(moonLon, birth) {
  const span = 360 / 27;
  const nak = Math.floor(moonLon / span);
  const traversed = (moonLon % span) / span;
  let i = nak % 9;
  const yearMs = 365.25 * 86400000;
  let start = new Date(birth.getTime() - traversed * DASHA_SEQUENCE[i][1] * yearMs);
  const periods = [];
  while (periods.length < 10) {
    const [lord, years] = DASHA_SEQUENCE[i];
    const end = new Date(start.getTime() + years * yearMs);
    periods.push({ lord, years, start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) });
    start = end;
    i = (i + 1) % 9;
  }
  return periods;
}

/** Antardashas (sub-periods) within one mahadasha. */
export function antardashas(maha) {
  const startIdx = DASHA_SEQUENCE.findIndex(([l]) => l === maha.lord);
  const total = new Date(maha.end) - new Date(maha.start);
  let cursor = new Date(maha.start).getTime();
  const out = [];
  for (let k = 0; k < 9; k++) {
    const [lord, years] = DASHA_SEQUENCE[(startIdx + k) % 9];
    const len = (total * years) / 120;
    out.push({ lord, start: new Date(cursor).toISOString().slice(0, 10), end: new Date(cursor + len).toISOString().slice(0, 10) });
    cursor += len;
  }
  return out;
}

/**
 * Build a Vedic birth chart (sidereal, Lahiri, whole-sign houses).
 * @param {{date:string,time:string,lat:number,lon:number,tz:string}} birth
 */
export function computeKundli(birth, now = new Date()) {
  const utc = localToUtc(birth.date, birth.time, birth.tz);
  const raw = planetPositions(utc);
  const ascLon = ascendant(utc, birth.lat, birth.lon);
  const lagnaSign = signOf(ascLon);

  const planets = PLANETS.map((p) => {
    const { lon, retrograde } = raw[p.key];
    const sign = signOf(lon);
    return {
      ...p,
      longitude: Number(lon.toFixed(4)),
      sign: SIGNS[sign].name,
      signIndex: sign,
      degree: formatDms(lon),
      house: ((sign - lagnaSign + 12) % 12) + 1,
      nakshatra: nakshatraOf(lon),
      retrograde,
    };
  });

  const moon = planets.find((p) => p.key === 'Moon');
  const sun = planets.find((p) => p.key === 'Sun');
  const mars = planets.find((p) => p.key === 'Mars');
  const marsFromMoon = ((mars.signIndex - moon.signIndex + 12) % 12) + 1;
  const doshaHouses = [1, 2, 4, 7, 8, 12];
  const manglik = {
    fromLagna: doshaHouses.includes(mars.house),
    fromMoon: doshaHouses.includes(marsFromMoon),
  };
  manglik.status = manglik.fromLagna && manglik.fromMoon ? 'High' : manglik.fromLagna || manglik.fromMoon ? 'Mild' : 'None';

  const dashas = vimshottari(moon.longitude, utc);
  const current = dashas.find((d) => new Date(d.start) <= now && now < new Date(d.end)) || null;
  const currentAntar = current ? antardashas(current).find((d) => new Date(d.start) <= now && now < new Date(d.end)) : null;

  const houses = Array.from({ length: 12 }, (_, h) => {
    const signIndex = (lagnaSign + h) % 12;
    return { house: h + 1, signIndex, sign: SIGNS[signIndex].name, planets: planets.filter((p) => p.house === h + 1).map((p) => p.short) };
  });

  return {
    birthUtc: utc.toISOString(),
    ayanamsa: Number(ayanamsa(utc).toFixed(4)),
    lagna: { sign: SIGNS[lagnaSign].name, signIndex: lagnaSign, degree: formatDms(ascLon), longitude: Number(ascLon.toFixed(4)), nakshatra: nakshatraOf(ascLon) },
    moonSign: { name: SIGNS[moon.signIndex].name, key: SIGNS[moon.signIndex].key, hindi: SIGNS[moon.signIndex].hindi },
    sunSign: { name: SIGNS[sun.signIndex].name, key: SIGNS[sun.signIndex].key },
    nakshatra: moon.nakshatra,
    planets,
    houses,
    manglik,
    dasha: { periods: dashas, current, currentAntar },
  };
}

/** Sidereal sign the Moon is transiting at a given instant (used for daily horoscopes). */
export function moonTransitSign(date = new Date()) {
  return signOf(siderealLongitude('Moon', date));
}
