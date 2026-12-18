// campaign.js — the festival route: five named rival kite-masters, each
// harder than the last, and the boons drafted between duels. Winning a
// duel offers a choice of three boons; losing ends the festival run.

export const RIVALS = [
  {
    name: 'Pell the Stringer', title: 'Apprentice of the Harbor Strings',
    life: 20, aggression: 0.45, tensionBonus: 0, hue: '#14707e', hat: 'cap',
    taunt: 'Mind the gulls. They cheat worse than I do.',
  },
  {
    name: 'Widow Saffron', title: 'Keeper of the Rooftop Banners',
    life: 24, aggression: 0.6, tensionBonus: 0, hue: '#e8890c', hat: 'scarf',
    taunt: 'Every banner on these roofs is a duel I already won.',
  },
  {
    name: 'Captain Ivo Rook', title: 'Harbor Gale Champion, Twice',
    life: 26, aggression: 0.72, tensionBonus: 1, hue: '#2e7d4f', hat: 'tricorn',
    taunt: 'I read the wind the way you read a menu, friend.',
  },
  {
    name: 'The Crane Sisters', title: 'Two Flyers, One String',
    life: 30, aggression: 0.85, tensionBonus: 1, hue: '#c73e5a', hat: 'twin',
    taunt: 'You are not duelling a person. You are duelling a weather system.',
  },
  {
    name: 'Master Anselm Gust', title: 'Founder of the Festival, Unbeaten 31 Years',
    life: 34, aggression: 0.95, tensionBonus: 2, hue: '#3b2d6b', hat: 'crown',
    taunt: 'The sky itself asked me to go easy on you. I declined.',
  },
];

export const BOONS = [
  { kind: 'mend', label: 'Mended Sail', detail: '+8 Sky (life) right now, and +4 max Sky.' },
  { kind: 'tension', label: 'Longer String', detail: '+1 tension every round, for the rest of the festival.' },
  { kind: 'draw', label: 'Second Pair of Hands', detail: 'Draw up to 7 kites each round instead of 6.' },
  { kind: 'counter', label: 'Sharpened Ribbons', detail: 'Your counter bonus is +3 instead of +2 (Gust Aces +5).' },
  { kind: 'ward', label: 'Paper Ward', detail: 'The first damage you take each duel is halved, rounded down.' },
];

export function draftChoices(rng, ownedKinds) {
  const pool = BOONS.filter((b) => !ownedKinds.includes(b.kind));
  const picks = [];
  const copy = pool.slice();
  while (picks.length < 3 && copy.length > 0) {
    picks.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]);
  }
  return picks;
}

export function tensionForRound(round, bonus) {
  return Math.min(4 + round, 8) + bonus;
}

export const MAX_ROUNDS = 7;
export const PLAYER_START_LIFE = 30;
