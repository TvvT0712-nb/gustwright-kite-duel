// rival-ai.js — the rival kite-master. It commits face-down BEFORE you
// play, telegraphs that commitment honestly (how many kites, where the
// weight sits, what it read in your last round), and adapts: whatever suit
// you leaned on last round, it brings the suit that counters it. Readable
// enough to counter, never random noise.

import { SUITS, LANES } from './cards-data.js';
import { counterOf } from './rules-combos.js';

// What the rival learned from the player's last revealed round.
export function readPlayerSuits(playerLanesLastRound) {
  const counts = {};
  for (const cards of playerLanesLastRound || []) {
    for (const card of cards) counts[card.suit] = (counts[card.suit] || 0) + 1;
  }
  let topSuit = null;
  let topCount = 0;
  for (const [suit, count] of Object.entries(counts)) {
    if (count > topCount) { topSuit = suit; topCount = count; }
  }
  if (!topSuit) return { topSuit: null, topCount: 0, counterSuit: null, counts };
  return { topSuit, topCount, counterSuit: counterOf(topSuit), counts };
}

function cardDesire(card, read, favouredSuits) {
  let desire = card.value;
  if (read.counterSuit && card.suit === read.counterSuit) desire += 5; // bring the counter
  if (favouredSuits.includes(card.suit)) desire += 2; // ride a favoured wind
  if (card.kind === 'anchor') desire += 1.5;
  if (card.kind === 'gust-ace') desire += 1;
  return desire / card.cost; // value per tension keeps the rival honest
}

// Plan a face-down commitment within a tension budget.
// Returns the lanes, what was spent, and the telegraphed intent lines the
// table prints. favouredSuits: this round's favoured suit per lane.
export function planRivalCommit(hand, read, rng, options) {
  const { tension, aggression = 0.6, favouredSuits = [] } = options;
  const ranked = hand
    .map((card) => ({ card, desire: cardDesire(card, read, favouredSuits) + rng() * 1.6 }))
    .sort((a, b) => b.desire - a.desire);

  const lanes = [[], [], []];
  let spent = 0;
  const maxCards = aggression > 0.75 ? 4 : 3;
  // Lane order: favoured lanes first, shuffled a little so the weight
  // is not always in the same place.
  const laneOrder = [0, 1, 2].sort(() => rng() - 0.5);
  let laneCursor = 0;
  for (const { card } of ranked) {
    if (lanes.flat().length >= maxCards) break;
    if (spent + card.cost > tension) continue;
    // Prefer a lane that favours this card; otherwise spread the weight.
    let laneIndex = favouredSuits.findIndex((suit, i) => suit === card.suit && lanes[i].length < 2);
    if (laneIndex === -1) {
      laneIndex = laneOrder[laneCursor % 3];
      laneCursor++;
      if (lanes[laneIndex].length >= 2) laneIndex = lanes.findIndex((l) => l.length < 2);
      if (laneIndex === -1) break;
    }
    lanes[laneIndex].push(card);
    spent += card.cost;
  }
  // Never commit nothing: if tension somehow bought no card, fly the cheapest.
  if (lanes.flat().length === 0 && hand.length > 0) {
    const cheapest = hand.slice().sort((a, b) => a.cost - b.cost)[0];
    lanes[1].push(cheapest);
    spent = cheapest.cost;
  }

  const committed = lanes.flat();
  const laneWeights = lanes.map((cards) => cards.reduce((sum, c) => sum + c.value, 0));
  const heaviestLane = laneWeights.indexOf(Math.max(...laneWeights));
  const readLine = read.topSuit
    ? `Reads you: ${read.topCount}× ${SUITS[read.topSuit].label} last round — so it brings ${SUITS[read.counterSuit].label}, which ${SUITS[read.counterSuit].verb} ${SUITS[read.topSuit].label}.`
    : 'Reads you: nothing yet — this is its first look at your flying.';
  const intentText = `Commits ${committed.length} kite${committed.length === 1 ? '' : 's'} face-down, heaviest at ${LANES[heaviestLane].name}.`;
  return { lanes, spent, committed, heaviestLane, laneWeights, intentText, readLine };
}
