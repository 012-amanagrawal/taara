export const SIGNS = [
  { key: 'aries', name: 'Aries', hindi: 'Mesh', symbol: '♈', element: 'Fire', lord: 'Mars', dates: 'Mar 21 – Apr 19' },
  { key: 'taurus', name: 'Taurus', hindi: 'Vrishabh', symbol: '♉', element: 'Earth', lord: 'Venus', dates: 'Apr 20 – May 20' },
  { key: 'gemini', name: 'Gemini', hindi: 'Mithun', symbol: '♊', element: 'Air', lord: 'Mercury', dates: 'May 21 – Jun 20' },
  { key: 'cancer', name: 'Cancer', hindi: 'Kark', symbol: '♋', element: 'Water', lord: 'Moon', dates: 'Jun 21 – Jul 22' },
  { key: 'leo', name: 'Leo', hindi: 'Simha', symbol: '♌', element: 'Fire', lord: 'Sun', dates: 'Jul 23 – Aug 22' },
  { key: 'virgo', name: 'Virgo', hindi: 'Kanya', symbol: '♍', element: 'Earth', lord: 'Mercury', dates: 'Aug 23 – Sep 22' },
  { key: 'libra', name: 'Libra', hindi: 'Tula', symbol: '♎', element: 'Air', lord: 'Venus', dates: 'Sep 23 – Oct 22' },
  { key: 'scorpio', name: 'Scorpio', hindi: 'Vrishchik', symbol: '♏', element: 'Water', lord: 'Mars', dates: 'Oct 23 – Nov 21' },
  { key: 'sagittarius', name: 'Sagittarius', hindi: 'Dhanu', symbol: '♐', element: 'Fire', lord: 'Jupiter', dates: 'Nov 22 – Dec 21' },
  { key: 'capricorn', name: 'Capricorn', hindi: 'Makar', symbol: '♑', element: 'Earth', lord: 'Saturn', dates: 'Dec 22 – Jan 19' },
  { key: 'aquarius', name: 'Aquarius', hindi: 'Kumbh', symbol: '♒', element: 'Air', lord: 'Saturn', dates: 'Jan 20 – Feb 18' },
  { key: 'pisces', name: 'Pisces', hindi: 'Meen', symbol: '♓', element: 'Water', lord: 'Jupiter', dates: 'Feb 19 – Mar 20' },
];

export const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

// Vimshottari dasha lords in sequence, with their period in years.
export const DASHA_SEQUENCE = [
  ['Ketu', 7], ['Venus', 20], ['Sun', 6], ['Moon', 10], ['Mars', 7],
  ['Rahu', 18], ['Jupiter', 16], ['Saturn', 19], ['Mercury', 17],
];

export const PLANETS = [
  { key: 'Sun', short: 'Su', hindi: 'Surya' },
  { key: 'Moon', short: 'Mo', hindi: 'Chandra' },
  { key: 'Mars', short: 'Ma', hindi: 'Mangal' },
  { key: 'Mercury', short: 'Me', hindi: 'Budh' },
  { key: 'Jupiter', short: 'Ju', hindi: 'Guru' },
  { key: 'Venus', short: 'Ve', hindi: 'Shukra' },
  { key: 'Saturn', short: 'Sa', hindi: 'Shani' },
  { key: 'Rahu', short: 'Ra', hindi: 'Rahu' },
  { key: 'Ketu', short: 'Ke', hindi: 'Ketu' },
];

// Lahiri (Chitrapaksha) ayanamsa at J2000.0, in degrees.
export const LAHIRI_J2000 = 23.857;
