// cards-data.js — the 36 kite cards of Gustwright: four suits told apart by
// colour AND shape, values 1-9, a name and a one-line flavour for every card.
// Suit cycle (the counter wheel printed on the table):
//   Sun scorches Pine · Pine drinks Wave · Wave soaks Crane · Crane shades Sun

export const SUITS = {
  sun: {
    key: 'sun', label: 'Sun', shape: 'disc', color: '#e8890c', deep: '#9a5403',
    beats: 'pine', verb: 'scorches', note: 523.25,
    names: ['First Light', 'Ember Kite', 'Noon Disc', 'Harvest Sun', 'Solar Sail',
      'Brass Halo', 'Solstice Wing', 'Crown of Noon', 'The Tenth Sun'],
  },
  pine: {
    key: 'pine', label: 'Pine', shape: 'triangle', color: '#2e7d4f', deep: '#17452b',
    beats: 'wave', verb: 'drinks', note: 392.0,
    names: ['Seedling', 'Green Needle', 'Hill Pine', 'Rain Catcher', 'Old Root',
      'Forest Sail', 'Winter Pine', 'Anchor Pine', 'The First Tree'],
  },
  wave: {
    key: 'wave', label: 'Wave', shape: 'crescent', color: '#14707e', deep: '#0a3f47',
    beats: 'crane', verb: 'soaks', note: 440.0,
    names: ['Puddle Skip', 'Harbor Chop', 'Tide Ribbon', 'Breaker', 'Deep Current',
      'Storm Sail', 'Ninth Wave', 'Anchor Wave', 'The Drowning Bell'],
  },
  crane: {
    key: 'crane', label: 'Crane', shape: 'diamond', color: '#c73e5a', deep: '#7c1f36',
    beats: 'sun', verb: 'shades', note: 587.33,
    names: ['Paper Crane', 'Dawn Wing', 'River Crane', 'Scarlet Neck', 'High Circler',
      'Festival Crane', 'Storm Dancer', 'Anchor Crane', 'The Thousandth Crane'],
  },
};

export const SUIT_ORDER = ['sun', 'pine', 'wave', 'crane'];

// Kinds: plain kites fly straight. Anchors (the 8s) cannot be countered —
// the opposing suit earns no counter bonus from them. Aces (the 9s) are
// Gust Aces: their counter bonus is doubled when they counter.
export function kindForValue(value) {
  if (value === 8) return 'anchor';
  if (value === 9) return 'gust-ace';
  return 'plain';
}

export function kindLabel(kind) {
  if (kind === 'anchor') return 'ANCHOR · cannot be countered';
  if (kind === 'gust-ace') return 'GUST ACE · counter +4';
  return '';
}

export function buildDeckCards() {
  const cards = [];
  for (const suitKey of SUIT_ORDER) {
    const suit = SUITS[suitKey];
    for (let value = 1; value <= 9; value++) {
      cards.push({
        id: `${suitKey}-${value}`,
        suit: suitKey,
        value,
        cost: Math.ceil(value / 3),
        kind: kindForValue(value),
        name: suit.names[value - 1],
      });
    }
  }
  return cards;
}

// The three wind lanes. Each lane favours one suit (+2 per card of that
// suit flown there); the favoured suit rotates every round so no lane
// stays solved.
export const LANES = [
  { name: 'Harbor Gale', place: 'over the fishing boats', hue: '#14707e' },
  { name: 'Rooftop Drift', place: 'above the tiled roofs', hue: '#c73e5a' },
  { name: 'Festival Updraft', place: 'through the banner strings', hue: '#e8890c' },
];

export function laneFavouredSuit(laneIndex, round) {
  return SUIT_ORDER[(laneIndex + round - 1) % 4];
}
