// Rule tests for Gustwright. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beats, laneScore, findCombos, resolveRound, makeDeck, mulberry32 } from '../game/src/rules-combos.js';
import { buildDeckCards } from '../game/src/cards-data.js';
import { planRivalCommit, readPlayerSuits } from '../game/src/rival-ai.js';

const card = (suit, value, kind = 'plain') => ({ id: `${suit}-${value}-${kind}`, suit, value, cost: Math.ceil(value / 3), kind, name: `${suit} ${value}` });

test('counter wheel is a 4-cycle: sun>pine>wave>crane>sun', () => {
  assert.equal(beats('sun', 'pine'), true);
  assert.equal(beats('pine', 'wave'), true);
  assert.equal(beats('wave', 'crane'), true);
  assert.equal(beats('crane', 'sun'), true);
  assert.equal(beats('pine', 'sun'), false);
  assert.equal(beats('sun', 'wave'), false);
});

test('lane score adds values, favoured-suit bonus and counter bonus', () => {
  const lane = { name: 'Harbor Gale', favored: 'wave' };
  const mine = [card('wave', 5), card('sun', 4)];
  const theirs = [card('crane', 6)];
  const s = laneScore(mine, theirs, lane);
  // 5+4 values, +2 favoured wave, +2 counter (wave soaks crane) = 13
  assert.equal(s.total, 13);
  assert.equal(s.counter, 2);
  assert.equal(s.favoured, 2);
});

test('anchor cards grant no counter bonus to the opponent', () => {
  const lane = { name: 'Rooftop Drift', favored: 'pine' };
  const mine = [card('wave', 5)];
  const theirs = [card('crane', 8, 'anchor')];
  assert.equal(laneScore(mine, theirs, lane).counter, 0);
});

test('combos: gust chain, crosswind pair, perfect tension', () => {
  const lanes = [
    [card('sun', 3)],
    [card('sun', 5)],
    [card('sun', 5)],
  ];
  const combos = findCombos(lanes, { tensionSpent: 6, tensionTotal: 6 });
  const kinds = combos.map((c) => c.kind);
  assert.ok(kinds.includes('chain'), 'same suit in all 3 lanes is a chain');
  assert.ok(kinds.includes('pair'), 'same value in two lanes is a pair');
  assert.ok(kinds.includes('perfect'), 'spending all tension is perfect');
  assert.ok(combos.reduce((a, c) => a + c.bonus, 0) >= 9);
});

test('resolveRound deals lane-diff damage plus combo damage, skyline for sweeping', () => {
  const lanes = [
    { name: 'A', favored: 'sun' },
    { name: 'B', favored: 'wave' },
    { name: 'C', favored: 'crane' },
  ];
  const player = [[card('sun', 9)], [card('wave', 9)], [card('crane', 9)]];
  const rival = [[card('pine', 1)], [card('crane', 2)], [card('sun', 3)]];
  const r = resolveRound(player, rival, lanes, { tensionSpent: 9, tensionTotal: 9 }, { tensionSpent: 3, tensionTotal: 6 });
  assert.equal(r.playerLanesWon, 3);
  assert.ok(r.damageToRival > 20, `sweep should hurt, got ${r.damageToRival}`);
  assert.equal(r.damageToPlayer, 0);
  assert.ok(r.playerCombos.some((c) => c.kind === 'skyline'));
});

test('deck has 36 distinct cards, 4 suits x values 1-9, costs 1-3', () => {
  const deck = buildDeckCards();
  assert.equal(deck.length, 36);
  assert.equal(new Set(deck.map((c) => c.id)).size, 36);
  for (const c of deck) {
    assert.ok(c.value >= 1 && c.value <= 9);
    assert.ok(c.cost >= 1 && c.cost <= 3);
    assert.ok(c.name.length > 3);
  }
});

test('seeded shuffle is deterministic', () => {
  const a = makeDeck(buildDeckCards(), mulberry32(42)).map((c) => c.id).join(',');
  const b = makeDeck(buildDeckCards(), mulberry32(42)).map((c) => c.id).join(',');
  assert.equal(a, b);
});

test('rival reads the player and brings the counter suit', () => {
  const hand = [card('sun', 5), card('pine', 5), card('wave', 5), card('crane', 5), card('sun', 2)];
  const read = readPlayerSuits([[card('wave', 4)], [card('wave', 6)], []]);
  assert.equal(read.topSuit, 'wave');
  assert.equal(read.counterSuit, 'pine'); // pine drinks wave
  const plan = planRivalCommit(hand, read, mulberry32(7), { tension: 6, aggression: 0.7 });
  const committed = plan.lanes.flat();
  assert.ok(committed.length >= 2 && committed.length <= 4);
  assert.ok(committed.some((c) => c.suit === 'pine'), 'rival should commit its counter card');
  assert.ok(plan.intentText.length > 20);
  assert.ok(plan.heaviestLane >= 0 && plan.heaviestLane <= 2);
});
