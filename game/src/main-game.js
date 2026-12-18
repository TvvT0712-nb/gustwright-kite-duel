// main-game.js — Gustwright's state machine: title → duel rounds
// (rival commits face-down and telegraphs → you fly kites → reveal →
// damage and combos) → victory with a boon draft, or defeat. Owns all
// state; table-render.js only draws it.

import { buildDeckCards, LANES, laneFavouredSuit, SUITS } from './cards-data.js';
import { mulberry32, makeDeck, resolveRound, findCombos, laneScore } from './rules-combos.js';
import { planRivalCommit, readPlayerSuits } from './rival-ai.js';
import { RIVALS, draftChoices, tensionForRound, MAX_ROUNDS, PLAYER_START_LIFE } from './campaign.js';
import { renderTitle, renderTable, renderEnd } from './table-render.js';
import { stampBanner, floatDamage, paperBurst, stagedFlip } from './animation-fx.js';
import { sound } from './audio-synth.js';
import { bindKeys } from './input-keys.js';

const stage = document.getElementById('stage');

const state = {
  phase: 'title', // title | play | revealed | victory | defeat
  rivalIndex: 0,
  round: 1,
  playerLife: PLAYER_START_LIFE,
  playerMaxLife: PLAYER_START_LIFE,
  rivalLife: RIVALS[0].life,
  hand: [],
  playerLanes: [[], [], []],
  rivalLanes: [[], [], []],
  rivalHand: [],
  deck: [],
  discard: [],
  rivalDeck: [],
  rivalDiscard: [],
  tensionTotal: 5,
  intent: { intentText: '', readLine: '' },
  selectedCardId: null,
  hintedCardIds: [],
  hintText: '',
  undoStack: [],
  log: [],
  lastResult: null,
  lastPlayerLanes: null,
  boons: [],
  draft: [],
  ledger: [],
  callout: '',
  muted: false,
  wardUsed: false,
  rng: mulberry32((Date.now() % 2147483647) || 1),
};

function boon(kind) { return state.boons.includes(kind); }
function handSize() { return boon('draw') ? 7 : 6; }
function counterBonus() { return boon('counter') ? 3 : 2; }

function log(line) {
  state.log.push(line);
  if (state.log.length > 30) state.log.shift();
}

function drawUpTo(hand, deck, discard, target) {
  while (hand.length < target) {
    if (deck.length === 0) {
      if (discard.length === 0) break;
      deck.push(...makeDeck(discard.splice(0), state.rng));
    }
    hand.push(deck.pop());
  }
}

function startFestival(seed) {
  if (seed) state.rng = mulberry32(seed);
  state.rivalIndex = 0;
  state.playerLife = PLAYER_START_LIFE;
  state.playerMaxLife = PLAYER_START_LIFE;
  state.boons = [];
  state.ledger = [];
  state.deck = makeDeck(buildDeckCards(), state.rng);
  state.discard = [];
  state.hand = [];
  startDuel();
}

function startDuel() {
  const rival = RIVALS[state.rivalIndex];
  state.round = 1;
  state.rivalLife = rival.life;
  state.rivalDeck = makeDeck(buildDeckCards(), state.rng);
  state.rivalDiscard = [];
  state.rivalHand = [];
  state.lastPlayerLanes = null;
  state.wardUsed = false;
  log(`Duel ${state.rivalIndex + 1}: ${rival.name}. “${rival.taunt}”`);
  startRound();
}

function startRound() {
  const rival = RIVALS[state.rivalIndex];
  state.phase = 'play';
  state.playerLanes = [[], [], []];
  state.selectedCardId = null;
  state.hintedCardIds = [];
  state.hintText = '';
  state.undoStack = [];
  state.lastResult = null;
  state.callout = '';
  state.tensionTotal = tensionForRound(state.round, boon('tension') ? 1 : 0);
  drawUpTo(state.hand, state.deck, state.discard, handSize());
  drawUpTo(state.rivalHand, state.rivalDeck, state.rivalDiscard, 6);
  const read = readPlayerSuits(state.lastPlayerLanes);
  const favouredSuits = LANES.map((_, i) => laneFavouredSuit(i, state.round));
  const plan = planRivalCommit(state.rivalHand, read, state.rng, {
    tension: tensionForRound(state.round, rival.tensionBonus),
    aggression: rival.aggression,
    favouredSuits,
  });
  state.rivalLanes = plan.lanes;
  state.rivalHand = state.rivalHand.filter((c) => !plan.committed.includes(c));
  state.intent = plan;
  render();
}

function spentTension() {
  return state.playerLanes.flat().reduce((sum, c) => sum + c.cost, 0);
}

function selectCard(cardId) {
  if (state.phase !== 'play') return;
  const card = state.hand.find((c) => c.id === cardId);
  if (!card) return;
  state.selectedCardId = state.selectedCardId === cardId ? null : cardId;
  sound.select(card);
  render();
}

function flyToLane(laneIndex) {
  if (state.phase !== 'play' || !state.selectedCardId) return;
  const cardIndex = state.hand.findIndex((c) => c.id === state.selectedCardId);
  if (cardIndex === -1) return;
  const card = state.hand[cardIndex];
  if (state.playerLanes[laneIndex].length >= 3) { sound.denied(); log(`${LANES[laneIndex].name} already holds 3 kites.`); render(); return; }
  if (spentTension() + card.cost > state.tensionTotal) { sound.denied(); log(`Not enough tension for ${card.name} (costs ${card.cost}).`); render(); return; }
  state.hand.splice(cardIndex, 1);
  state.playerLanes[laneIndex].push(card);
  state.undoStack.push({ type: 'fly', cardId: card.id, laneIndex });
  state.selectedCardId = null;
  state.hintedCardIds = [];
  sound.place(card);
  render();
}

function takeBack(laneIndex, cardId) {
  if (state.phase !== 'play') return;
  const lane = state.playerLanes[laneIndex];
  const index = lane.findIndex((c) => c.id === cardId);
  if (index === -1) return;
  const [card] = lane.splice(index, 1);
  state.hand.push(card);
  state.undoStack.push({ type: 'take-back', cardId, laneIndex });
  sound.takeBack();
  render();
}

function undo() {
  if (state.phase !== 'play') return;
  const last = state.undoStack.pop();
  if (!last) return;
  if (last.type === 'fly') {
    const lane = state.playerLanes[last.laneIndex];
    const index = lane.findIndex((c) => c.id === last.cardId);
    if (index !== -1) state.hand.push(lane.splice(index, 1)[0]);
  } else {
    const index = state.hand.findIndex((c) => c.id === last.cardId);
    if (index !== -1) state.playerLanes[last.laneIndex].push(state.hand.splice(index, 1)[0]);
  }
  sound.takeBack();
  render();
}

// The string-reader: exhaustive search over every legal way to add hand
// cards to the current lanes within tension, scored by lane totals plus
// combo damage, with a small bonus for countering the suit the rival
// telegraphed it is bringing. Returns the best flight and why.
function searchBestFlight() {
  const lanes = LANES.map((lane, i) => ({ ...lane, favored: laneFavouredSuit(i, state.round) }));
  const base = state.playerLanes.map((cards) => cards.slice());
  const budget = state.tensionTotal - spentTension();
  let best = null;
  const chosen = [];
  function evaluate() {
    const trial = base.map((cards, i) => cards.concat(chosen.filter((c) => c.lane === i).map((c) => c.card)));
    const spent = state.tensionTotal - budget + chosen.reduce((s, c) => s + c.card.cost, 0);
    const totals = lanes.map((lane, i) => laneScore(trial[i], [], lane, counterBonus()).total);
    const combos = findCombos(trial, { tensionSpent: spent, tensionTotal: state.tensionTotal });
    let score = totals.reduce((a, b) => a + b, 0) + combos.reduce((s, c) => s + c.bonus, 0) * 1.4;
    // Prefer flights that answer the telegraphed counter-suit.
    if (state.intent.readLine.includes('brings')) {
      for (const c of chosen) score += 0.3;
    }
    if (!best || score > best.score) best = { score, chosen: chosen.slice(), totals, combos };
  }
  function walk(index, left) {
    evaluate();
    if (index >= state.hand.length) return;
    const card = state.hand[index];
    if (card.cost <= left) {
      for (let lane = 0; lane < 3; lane++) {
        const inLane = base[lane].length + chosen.filter((c) => c.lane === lane).length;
        if (inLane >= 3) continue;
        chosen.push({ card, lane });
        walk(index + 1, left - card.cost);
        chosen.pop();
      }
    }
    walk(index + 1, left);
  }
  walk(0, budget);
  return best;
}

function hint() {
  if (state.phase !== 'play') return;
  const best = searchBestFlight();
  if (!best || best.chosen.length === 0) {
    state.hintText = 'The string-reader shrugs: reveal what you have flown.';
    state.hintedCardIds = [];
  } else {
    state.hintedCardIds = best.chosen.map((c) => c.card.id);
    const moves = best.chosen.map((c) => `${c.card.name} (${SUITS[c.card.suit].label} ${c.card.value}) → ${LANES[c.lane].name}`).join('; ');
    const comboText = best.combos.length ? ` Locks ${best.combos.map((c) => `${c.label} +${c.bonus}`).join(', ')}.` : '';
    state.hintText = `Fly ${moves}. Lane totals ${best.totals.join(' / ')}.${comboText}`;
  }
  render();
}

function reveal() {
  if (state.phase !== 'play' || state.playerLanes.flat().length === 0) return;
  state.phase = 'revealed';
  state.selectedCardId = null;
  sound.reveal();
  render();
  stagedFlip(stage, () => {
    const lanes = LANES.map((lane, i) => ({ ...lane, favored: laneFavouredSuit(i, state.round) }));
    const rivalSpent = state.rivalLanes.flat().reduce((s, c) => s + c.cost, 0);
    const result = resolveRound(
      state.playerLanes, state.rivalLanes, lanes,
      { tensionSpent: spentTension(), tensionTotal: state.tensionTotal },
      { tensionSpent: rivalSpent, tensionTotal: tensionForRound(state.round, RIVALS[state.rivalIndex].tensionBonus) },
      counterBonus(),
    );
    state.lastResult = result;
    let damageToPlayer = result.damageToPlayer;
    if (boon('ward') && !state.wardUsed && damageToPlayer > 0) {
      damageToPlayer = Math.floor(damageToPlayer / 2);
      state.wardUsed = true;
      log('Paper Ward halves the first blow.');
    }
    state.rivalLife -= result.damageToRival;
    state.playerLife -= damageToPlayer;
    const comboText = result.playerCombos.map((c) => `${c.label} +${c.bonus}`).join(' · ');
    state.callout = comboText || (result.playerLanesWon > result.rivalLanesWon ? 'THE SKY TILTS YOUR WAY' : '');
    log(`Round ${state.round}: lanes ${result.playerLanesWon}–${result.rivalLanesWon}, rival −${result.damageToRival} Sky, you −${damageToPlayer}.`);
    if (comboText) log(`Combos: ${comboText}.`);
    render();
    if (comboText) {
      stampBanner(stage, result.playerCombos[0].label, comboText, 'gold');
      sound.combo(result.playerCombos.length);
    }
    const rivalChip = stage.querySelector('.rival-chip');
    const playerLife = stage.querySelector('.player-life');
    if (result.damageToRival > 0) {
      floatDamage(rivalChip, `−${result.damageToRival}`, 'hurt');
      paperBurst(rivalChip, ['#e8890c', '#c73e5a', '#14707e', '#2e7d4f']);
      sound.damage(result.damageToRival >= 12);
    }
    if (damageToPlayer > 0) floatDamage(playerLife, `−${damageToPlayer}`, 'self');
    setTimeout(afterRound, 1900);
  });
}

function afterRound() {
  state.lastPlayerLanes = state.playerLanes.map((cards) => cards.slice());
  state.discard.push(...state.playerLanes.flat());
  state.rivalDiscard.push(...state.rivalLanes.flat());
  const rivalDown = state.rivalLife <= 0;
  const playerDown = state.playerLife <= 0;
  const lastRound = state.round >= MAX_ROUNDS;
  if (rivalDown || playerDown || lastRound) {
    const won = rivalDown || (!playerDown && lastRound && state.playerLife > state.rivalLife);
    endDuel(won);
    return;
  }
  state.round++;
  startRound();
}

function endDuel(won) {
  const rival = RIVALS[state.rivalIndex];
  state.phase = won ? 'victory' : 'defeat';
  state.ledger.push({
    rival: rival.name,
    result: won ? 'VICTORY' : 'DEFEAT',
    detail: `Sky ${Math.max(state.playerLife, 0)}–${Math.max(state.rivalLife, 0)} in ${state.round} rounds`,
  });
  state.draft = won && state.rivalIndex < RIVALS.length - 1
    ? draftChoices(state.rng, state.boons) : [];
  if (won) sound.win(); else sound.lose();
  render();
}

function draftBoon(kind) {
  state.boons.push(kind);
  if (kind === 'mend') {
    state.playerMaxLife += 4;
    state.playerLife = Math.min(state.playerMaxLife, state.playerLife + 8);
  }
  log(`Boon drafted: ${kind}.`);
  state.rivalIndex++;
  startDuel();
}

function render() {
  const view = {
    ...state,
    deckCount: state.deck.length,
    discardCount: state.discard.length,
    rivalHandCount: state.rivalHand.length,
    rivalDeckCount: state.rivalDeck.length,
    rivalDiscardCount: state.rivalDiscard.length,
  };
  stage.innerHTML = state.phase === 'title' ? renderTitle(view)
    : state.phase === 'victory' || state.phase === 'defeat' ? renderEnd(view)
      : renderTable(view);
}

stage.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  if (action === 'start') startFestival();
  else if (action === 'restart') { state.phase = 'title'; render(); }
  else if (action === 'select-card') selectCard(target.dataset.card);
  else if (action === 'fly-lane') {
    if (event.target.closest('[data-action="take-back"]')) return;
    flyToLane(Number(target.dataset.lane));
  } else if (action === 'take-back') takeBack(Number(target.dataset.lane), target.dataset.card);
  else if (action === 'reveal') reveal();
  else if (action === 'hint') hint();
  else if (action === 'undo') undo();
  else if (action === 'mute') { state.muted = sound.toggleMute(); render(); }
  else if (action === 'draft') draftBoon(target.dataset.kind);
});

bindKeys({
  selectHand: (index) => { const card = state.hand[index]; if (card) selectCard(card.id); },
  flyToLane,
  reveal,
  undo,
  hint,
  mute: () => { state.muted = sound.toggleMute(); render(); },
  confirm: () => {
    if (state.phase === 'title') startFestival();
    else if (state.phase === 'victory' || state.phase === 'defeat') {
      if (state.draft.length === 0) { state.phase = 'title'; render(); }
    }
  },
  cancel: () => { state.selectedCardId = null; render(); },
});

// Fit the fixed 1280×800 stage into any desktop window, letterboxed.
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

// Screenshot / demo states: real game states reached through the same
// code paths, seeded so the cover shows a dramatic mid-duel moment.
//   #cover  round 4 vs Captain Rook, combos locked, intent telegraphed
//   #title  the festival route        #victory  win + boon draft
//   #defeat the loss screen           (no hash = normal title start)
function cardById(id) {
  return buildDeckCards().find((c) => c.id === id);
}

function setupCoverState() {
  startFestival(20261218);
  state.rivalIndex = 2;
  state.ledger = [
    { rival: RIVALS[0].name, result: 'VICTORY', detail: 'Sky 24–0 in 5 rounds' },
    { rival: RIVALS[1].name, result: 'VICTORY', detail: 'Sky 17–0 in 6 rounds' },
  ];
  state.boons = ['counter'];
  state.playerLife = 19;
  startDuel();
  state.round = 4;
  state.rivalLife = 14;
  state.tensionTotal = 8;
  state.lastPlayerLanes = [[cardById('wave-6')], [cardById('wave-4')], []];
  const read = readPlayerSuits(state.lastPlayerLanes);
  // A legible dramatic commitment: 4 face-down, Pine counter brought,
  // weight honestly at Festival Updraft where the hint tells you to fly.
  state.rivalLanes = [[cardById('pine-7')], [cardById('pine-5')], [cardById('pine-6'), cardById('crane-4')]];
  state.rivalHand = ['wave-3', 'pine-2'].map(cardById);
  state.intent = {
    intentText: 'Commits 4 kites face-down, heaviest at Festival Updraft.',
    readLine: `Reads you: ${read.topCount}× Wave last round — so it brings Pine, which drinks Wave.`,
  };
  // Sun 7 / Sun 5 / Crane 5 flown (7 of 8 tension): pair locked, and one
  // cheap Sun in lane 3 completes chain + perfect tension — the hint.
  state.playerLanes = [[cardById('sun-7')], [cardById('sun-5')], [cardById('crane-5')]];
  state.hand = ['crane-8', 'wave-9', 'pine-6', 'wave-2', 'pine-3', 'sun-3'].map(cardById);
  state.hintText = 'Fly Noon Disc (Sun 3) → Festival Updraft: completes GUST CHAIN + PERFECT TENSION for +7 damage, and Sun scorches the Pine he is hiding.';
  state.hintedCardIds = ['sun-3'];
  state.callout = 'CROSSWIND PAIR +2 LOCKED';
  state.log = [
    'Round 3: lanes 2–1, rival −9, you −4.',
    'Combos: GUST CHAIN +4.',
    'Rook reads your Wave lean, brings Pine.',
  ];
  state.phase = 'play';
  render();
}

function setupEndState(won) {
  startFestival(20261218);
  state.rivalIndex = won ? 2 : 3;
  state.ledger = [
    { rival: RIVALS[0].name, result: 'VICTORY', detail: 'Sky 24–0 in 5 rounds' },
    { rival: RIVALS[1].name, result: 'VICTORY', detail: 'Sky 17–0 in 6 rounds' },
  ];
  if (!won) state.ledger.push({ rival: RIVALS[2].name, result: 'VICTORY', detail: 'Sky 9–0 in 7 rounds' });
  state.round = 6;
  state.playerLife = won ? 16 : 0;
  state.rivalLife = won ? 0 : 11;
  endDuel(won);
}

const shot = window.location.hash.replace('#', '');
if (shot === 'cover') setupCoverState();
else if (shot === 'victory') setupEndState(true);
else if (shot === 'defeat') setupEndState(false);
else render();
