// rules-combos.js — pure Gustwright rules: the counter wheel, lane scoring,
// the four combo families, and round resolution. No DOM, no randomness of
// its own (callers pass a seeded rng), so the same code is unit-tested in
// Node and played in the browser.

import { SUITS } from './cards-data.js';

export function beats(suitA, suitB) {
  return SUITS[suitA].beats === suitB;
}

export function counterOf(suit) {
  // The suit that beats `suit` on the wheel.
  return Object.keys(SUITS).find((key) => SUITS[key].beats === suit);
}

// Deterministic rng (mulberry32): screenshot states and tests seed it;
// live play seeds it once per duel.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeDeck(cards, rng) {
  const deck = cards.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Score one side of one lane against the cards facing it.
//   values     — sum of card values
//   favoured   — +2 per card of the lane's favoured suit
//   counter    — +2 per card whose suit beats a non-anchor opposing suit
//                (Gust Aces counter for +4 instead of +2)
export function laneScore(myCards, opposingCards, lane, counterBonus = 2) {
  let values = 0;
  let favoured = 0;
  let counter = 0;
  const counterableSuits = new Set(
    opposingCards.filter((c) => c.kind !== 'anchor').map((c) => c.suit),
  );
  for (const card of myCards) {
    values += card.value;
    if (card.suit === lane.favored) favoured += 2;
    if (counterableSuits.has(SUITS[card.suit].beats)) {
      counter += card.kind === 'gust-ace' ? counterBonus + 2 : counterBonus;
    }
  }
  return { values, favoured, counter, total: values + favoured + counter };
}

export const COMBO_DEFS = [
  { kind: 'chain', label: 'GUST CHAIN', bonus: 4, how: 'same suit in all 3 lanes' },
  { kind: 'pair', label: 'CROSSWIND PAIR', bonus: 2, how: 'same value in 2 lanes' },
  { kind: 'skyline', label: 'SKYLINE SWEEP', bonus: 5, how: 'win all 3 lanes' },
  { kind: 'perfect', label: 'PERFECT TENSION', bonus: 3, how: 'spend every tension' },
];

// Combos that depend only on what you flew (skyline needs the result, so
// resolveRound adds it). lanesCards: array of 3 arrays of cards.
export function findCombos(lanesCards, tension) {
  const combos = [];
  const suitsPerLane = lanesCards.map((cards) => new Set(cards.map((c) => c.suit)));
  for (const suit of Object.keys(SUITS)) {
    if (suitsPerLane.every((set) => set.has(suit))) {
      combos.push({ kind: 'chain', label: 'GUST CHAIN', bonus: 4, detail: `${SUITS[suit].label} in every lane` });
    }
  }
  const valueLanes = new Map();
  lanesCards.forEach((cards, laneIndex) => {
    for (const card of cards) {
      if (!valueLanes.has(card.value)) valueLanes.set(card.value, new Set());
      valueLanes.get(card.value).add(laneIndex);
    }
  });
  for (const [value, laneSet] of valueLanes) {
    if (laneSet.size >= 2) {
      combos.push({ kind: 'pair', label: 'CROSSWIND PAIR', bonus: 2, detail: `two ${value}s across lanes` });
    }
  }
  if (tension && tension.tensionTotal > 0 && tension.tensionSpent === tension.tensionTotal
      && lanesCards.some((cards) => cards.length > 0)) {
    combos.push({ kind: 'perfect', label: 'PERFECT TENSION', bonus: 3, detail: 'every string taut' });
  }
  return combos;
}

// Resolve a full round. playerLanes/rivalLanes: 3 arrays of cards each.
// lanes: [{name, favored}] with the round's favoured suits filled in.
// The loser of a lane takes the score difference as damage; combo bonuses
// are extra damage to the other side. Ties in a lane deal nothing.
export function resolveRound(playerLanes, rivalLanes, lanes, playerTension, rivalTension, playerCounterBonus = 2) {
  const laneResults = lanes.map((lane, i) => {
    const player = laneScore(playerLanes[i], rivalLanes[i], lane, playerCounterBonus);
    const rival = laneScore(rivalLanes[i], playerLanes[i], lane);
    return { lane, player, rival, winner: player.total > rival.total ? 'player' : rival.total > player.total ? 'rival' : 'tie' };
  });
  const playerLanesWon = laneResults.filter((r) => r.winner === 'player').length;
  const rivalLanesWon = laneResults.filter((r) => r.winner === 'rival').length;

  const playerCombos = findCombos(playerLanes, playerTension);
  const rivalCombos = findCombos(rivalLanes, rivalTension);
  if (playerLanesWon === 3) playerCombos.push({ kind: 'skyline', label: 'SKYLINE SWEEP', bonus: 5, detail: 'all three winds taken' });
  if (rivalLanesWon === 3) rivalCombos.push({ kind: 'skyline', label: 'SKYLINE SWEEP', bonus: 5, detail: 'all three winds taken' });

  let damageToRival = playerCombos.reduce((sum, c) => sum + c.bonus, 0);
  let damageToPlayer = rivalCombos.reduce((sum, c) => sum + c.bonus, 0);
  for (const r of laneResults) {
    if (r.winner === 'player') damageToRival += r.player.total - r.rival.total;
    if (r.winner === 'rival') damageToPlayer += r.rival.total - r.player.total;
  }
  return { laneResults, playerLanesWon, rivalLanesWon, playerCombos, rivalCombos, damageToRival, damageToPlayer };
}

// What the table shows before you commit: your lane totals against the
// rival's still-hidden commitment, plus the combos already locked in.
export function projectedTotals(playerLanes, lanes, playerTension) {
  return {
    laneTotals: lanes.map((lane, i) => laneScore(playerLanes[i], [], lane).total),
    combos: findCombos(playerLanes, playerTension),
  };
}
