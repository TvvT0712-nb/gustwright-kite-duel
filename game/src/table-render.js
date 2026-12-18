// table-render.js — draws every screen of Gustwright as HTML strings:
// the title with the festival route, the duel table (three wind lanes,
// both hands, the counter wheel, the rival's telegraphed intent, live
// projection), and the win/loss screens with the boon draft. Pure
// rendering: state in, markup out; main-game.js owns the state.

import { SUITS, LANES, laneFavouredSuit, kindLabel } from './cards-data.js';
import { COMBO_DEFS, projectedTotals } from './rules-combos.js';
import { kiteArtSVG, cardBackSVG, rivalPortraitSVG, counterWheelSVG, suitEmblemSVG } from './card-art.js';
import { RIVALS, MAX_ROUNDS } from './campaign.js';
import { KEY_HINTS } from './input-keys.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

function tensionPips(total, spent) {
  let pips = '';
  for (let i = 0; i < total; i++) pips += `<span class="pip ${i < spent ? 'spent' : 'ready'}"></span>`;
  return `<span class="pips" aria-label="tension ${total - spent} of ${total} left">${pips}</span>`;
}

function lifeBar(life, maxLife, tone) {
  const pct = Math.max(0, Math.min(100, (life / maxLife) * 100));
  return `<span class="life-bar tone-${tone}"><span class="life-fill" style="width:${pct.toFixed(1)}%"></span></span>`;
}

// One kite card. size: 'hand' (large, full text) or 'lane' (compact but
// the numeral and suit stay readable at thumbnail size).
export function cardHTML(card, options = {}) {
  const suit = SUITS[card.suit];
  const size = options.size || 'hand';
  const classes = ['card', `size-${size}`, `suit-${card.suit}`];
  if (options.selected) classes.push('selected');
  if (options.hinted) classes.push('hinted');
  if (options.unaffordable) classes.push('unaffordable');
  if (options.flipping) classes.push('flipping');
  const kind = kindLabel(card.kind);
  const action = options.action ? ` data-action="${options.action}"` : '';
  const data = options.data ? ` ${options.data}` : '';
  const tag = options.action ? 'button' : 'div';
  return `<${tag} class="${classes.join(' ')}" style="--suit:${suit.color};--suit-deep:${suit.deep}"${action}${data}
      aria-label="${esc(card.name)}, ${suit.label} ${card.value}, costs ${card.cost} tension${kind ? `, ${kind}` : ''}">
    <span class="card-top"><span class="card-value">${card.value}</span>${suitEmblemSVG(card.suit, size === 'hand' ? 24 : 19)}
      <span class="card-cost" title="tension cost">${'◆'.repeat(card.cost)}</span></span>
    <span class="card-art">${kiteArtSVG(card)}</span>
    <span class="card-name">${esc(card.name)}</span>
    ${size === 'hand' ? `<span class="card-suitline">${suit.label} ${suit.shape} · ${suit.verb} ${SUITS[suit.beats].label}</span>` : ''}
    ${kind ? `<span class="card-kind">${kind}</span>` : ''}
    ${options.keyHint ? `<span class="card-key">${options.keyHint}</span>` : ''}
  </${tag}>`;
}

function cardBackHTML(options = {}) {
  return `<div class="card size-lane face-down ${options.flipping ? 'flipping' : ''}" aria-label="rival kite, face down">
    <span class="card-art">${cardBackSVG()}</span>
    <span class="card-name back-name">FACE DOWN</span></div>`;
}

function campaignPips(state) {
  return RIVALS.map((rival, i) => {
    const cls = i < state.rivalIndex ? 'done' : i === state.rivalIndex ? 'current' : 'ahead';
    return `<span class="route-pip ${cls}" title="${esc(rival.name)}">${i < state.rivalIndex ? '✓' : i + 1}</span>`;
  }).join('<span class="route-line"></span>');
}

function headerHTML(state) {
  const rival = RIVALS[state.rivalIndex];
  return `<header class="topbar">
    <div class="brand"><span class="brand-kite">${suitEmblemSVG('crane', 26)}</span>
      <span class="brand-name">GUSTWRIGHT</span><span class="brand-sub">kite duel of the three winds</span></div>
    <div class="rival-chip">${rivalPortraitSVG(rival, 52)}
      <div class="rival-meta"><div class="rival-name">${esc(rival.name)}</div>
      <div class="rival-title">${esc(rival.title)}</div></div>
      <div class="life-block rival-life"><span class="life-label">RIVAL SKY</span>
        <span class="life-num">${state.rivalLife}</span>${lifeBar(state.rivalLife, rival.life, 'rival')}</div></div>
    <div class="round-block"><div class="round-label">ROUND ${state.round} / ${MAX_ROUNDS}</div>
      <div class="route">${campaignPips(state)}</div>
      <div class="route-label">DUEL ${state.rivalIndex + 1} OF ${RIVALS.length} · FESTIVAL ROUTE</div></div>
    <div class="life-block player-life"><span class="life-label">YOUR SKY</span>
      <span class="life-num">${state.playerLife}</span>${lifeBar(state.playerLife, state.playerMaxLife, 'player')}</div>
    <button class="icon-btn" data-action="mute" aria-label="toggle sound (M)">${state.muted ? '♪̸' : '♪'}<small>M</small></button>
  </header>`;
}

function leftRailHTML(state, lockedCombos) {
  const comboRows = COMBO_DEFS.map((def) => {
    const locked = lockedCombos.some((c) => c.kind === def.kind);
    return `<div class="combo-row ${locked ? 'locked' : ''}">
      <span class="combo-check">${locked ? '★' : '☆'}</span>
      <span class="combo-name">${def.label}</span><span class="combo-bonus">+${def.bonus}</span>
      <span class="combo-how">${def.how}</span></div>`;
  }).join('');
  const logRows = state.log.slice(-3).map((line) => `<div class="log-line">${esc(line)}</div>`).join('');
  return `<aside class="rail left-rail">
    <section class="panel wheel-panel"><h2>THE COUNTER WHEEL</h2>${counterWheelSVG()}
      <div class="wheel-lines">
        <span><b style="color:${SUITS.sun.deep}">Sun</b> scorches <b style="color:${SUITS.pine.deep}">Pine</b></span>
        <span><b style="color:${SUITS.pine.deep}">Pine</b> drinks <b style="color:${SUITS.wave.deep}">Wave</b></span>
        <span><b style="color:${SUITS.wave.deep}">Wave</b> soaks <b style="color:${SUITS.crane.deep}">Crane</b></span>
        <span><b style="color:${SUITS.crane.deep}">Crane</b> shades <b style="color:${SUITS.sun.deep}">Sun</b></span>
      </div></section>
    <section class="panel combo-panel"><h2>COMBOS · EXTRA DAMAGE</h2>${comboRows}</section>
    <section class="panel log-panel"><h2>FESTIVAL LOG</h2>${logRows || '<div class="log-line">The strings are taut. Fly.</div>'}</section>
  </aside>`;
}

function laneHTML(state, laneIndex, projection) {
  const lane = LANES[laneIndex];
  const favoured = laneFavouredSuit(laneIndex, state.round);
  const favSuit = SUITS[favoured];
  const rivalCards = state.rivalLanes[laneIndex];
  const playerCards = state.playerLanes[laneIndex];
  const revealed = state.phase === 'revealed' || state.phase === 'round-end';
  const result = state.lastResult?.laneResults?.[laneIndex];
  const rivalZone = rivalCards.length
    ? rivalCards.map((card) => revealed ? cardHTML(card, { size: 'lane' }) : cardBackHTML()).join('')
    : '<div class="empty-slot">no rival kite here</div>';
  const playerZone = playerCards.length
    ? playerCards.map((card) => cardHTML(card, { size: 'lane', action: 'take-back', data: `data-lane="${laneIndex}" data-card="${card.id}"` })).join('')
    : '<div class="empty-slot">fly a kite here · Q W E</div>';
  const rivalTotal = revealed && result ? result.rival.total : null;
  const verdict = revealed && result
    ? result.winner === 'player' ? `<span class="lane-verdict win">LANE YOURS +${result.player.total - result.rival.total}</span>`
      : result.winner === 'rival' ? `<span class="lane-verdict lose">LANE LOST −${result.rival.total - result.player.total}</span>`
        : '<span class="lane-verdict tie">DEAD CALM · TIE</span>'
    : '';
  const counterNote = revealed && result && result.player.counter > 0
    ? `<span class="counter-callout">COUNTER +${result.player.counter}!</span>` : '';
  return `<section class="lane ${state.selectedCardId ? 'targetable' : ''}" data-action="fly-lane" data-lane="${laneIndex}"
      style="--lane-hue:${lane.hue}" aria-label="${lane.name}, favours ${favSuit.label}">
    <div class="lane-head"><span class="lane-name">${lane.name.toUpperCase()}</span>
      <span class="favoured-badge" style="--suit:${favSuit.color}">${suitEmblemSVG(favoured, 16)} ${favSuit.label} +2</span></div>
    <div class="lane-place">${lane.place}</div>
    <div class="zone rival-zone">${rivalZone}</div>
    <div class="score-strip"><span class="score-you">YOU <b>${projection.laneTotals[laneIndex]}</b></span>
      <span class="score-vs">vs</span>
      <span class="score-rival">RIVAL <b>${rivalTotal === null ? '??' : rivalTotal}</b></span>${counterNote}${verdict}</div>
    <div class="zone player-zone">${playerZone}</div>
  </section>`;
}

function rightRailHTML(state, projection) {
  const rival = RIVALS[state.rivalIndex];
  const comboBonus = projection.combos.reduce((sum, c) => sum + c.bonus, 0);
  const comboLine = projection.combos.length
    ? projection.combos.map((c) => `${c.label} +${c.bonus}`).join(' · ')
    : 'no combo locked yet';
  const placed = state.playerLanes.flat().length;
  return `<aside class="rail right-rail">
    <section class="panel intent-panel"><h2>${esc(rival.name.split(' ')[0].toUpperCase())}'S INTENT · TELEGRAPHED</h2>
      <div class="intent-main">${esc(state.intent.intentText)}</div>
      <div class="intent-read">${esc(state.intent.readLine)}</div>
      <div class="intent-hand"><span class="rival-backs" aria-label="rival hand, ${state.rivalHandCount} kites face down">${'<span class="mini-back"></span>'.repeat(state.rivalHandCount)}</span>
        Rival hand ${state.rivalHandCount} · deck ${state.rivalDeckCount} · discard ${state.rivalDiscardCount}</div>
    </section>
    <section class="panel projection-panel"><h2>IF YOU REVEAL NOW</h2>
      <div class="projection-lanes">${projection.laneTotals.map((t, i) => `<span>${LANES[i].name.split(' ')[0]} <b>${t}</b></span>`).join('')}</div>
      <div class="projection-combo">Combos locked: <b>${comboLine}</b>${comboBonus ? ` <span class="combo-total">(+${comboBonus} damage)</span>` : ''}</div>
      <div class="projection-damage">${comboBonus ? `Banked combo damage <b>+${comboBonus}</b>, lane margins stack on top.` : 'No combo banked yet — chain, pair, or spend all tension.'}</div>
      <div class="projection-note">${placed === 0 ? 'Fly at least one kite, then reveal.' : 'Lane loser takes the difference. Combos add damage on top.'}</div>
    </section>
    <section class="panel hint-panel"><h2>STRING-READER'S HINT</h2>
      <div class="hint-text">${esc(state.hintText || 'Press H and the string-reader will search every legal flight for the strongest one.')}</div>
    </section>
    <div class="action-stack">
      <button class="btn reveal-btn" data-action="reveal" ${placed === 0 || state.phase !== 'play' ? 'disabled' : ''}>REVEAL THE SKY <small>SPACE</small></button>
      <div class="action-row">
        <button class="btn" data-action="hint">HINT <small>H</small></button>
        <button class="btn" data-action="undo" ${state.undoStack.length ? '' : 'disabled'}>UNDO <small>Z</small></button>
      </div>
    </div>
  </aside>`;
}

function handHTML(state) {
  const spent = state.playerLanes.flat().reduce((sum, c) => sum + c.cost, 0);
  const cards = state.hand.map((card, i) => cardHTML(card, {
    size: 'hand',
    action: 'select-card',
    data: `data-card="${card.id}"`,
    selected: state.selectedCardId === card.id,
    hinted: state.hintedCardIds.includes(card.id),
    unaffordable: spent + card.cost > state.tensionTotal,
    keyHint: String(i + 1),
  })).join('');
  return `<footer class="hand-row">
    <div class="hand-meta">
      <div class="tension-block"><span class="tension-label">TENSION</span>
        ${tensionPips(state.tensionTotal, spent)}
        <span class="tension-num">${state.tensionTotal - spent} / ${state.tensionTotal}</span></div>
      <div class="deck-counts">Your deck ${state.deckCount} · discard ${state.discardCount}</div>
      <div class="keys-line">${KEY_HINTS}</div>
    </div>
    <div class="hand">${cards || '<div class="empty-slot hand-empty">hand empty — reveal to draw the next round</div>'}</div>
  </footer>`;
}

export function renderTable(state) {
  const lanes = LANES.map((lane, i) => ({ ...lane, favored: laneFavouredSuit(i, state.round) }));
  const spent = state.playerLanes.flat().reduce((sum, c) => sum + c.cost, 0);
  const projection = projectedTotals(state.playerLanes, lanes, {
    tensionSpent: spent, tensionTotal: state.tensionTotal,
  });
  const locked = state.lastResult && state.phase !== 'play'
    ? state.lastResult.playerCombos : projection.combos;
  return `<div class="screen table-screen">
    ${headerHTML(state)}
    <div class="table-main">
      ${leftRailHTML(state, locked)}
      <div class="lanes">${[0, 1, 2].map((i) => laneHTML(state, i, projection)).join('')}</div>
      ${rightRailHTML(state, projection)}
    </div>
    ${handHTML(state)}
  </div>`;
}

function bottomKitesHTML() {
  const aces = [
    { suit: 'sun', value: 9, kind: 'gust-ace' },
    { suit: 'wave', value: 9, kind: 'gust-ace' },
    { suit: 'crane', value: 9, kind: 'gust-ace' },
    { suit: 'pine', value: 9, kind: 'gust-ace' },
  ];
  return `<div class="bottom-kites" aria-hidden="true">${aces.map((c) => `<span class="bk">${kiteArtSVG(c)}</span>`).join('')}</div>`;
}

export function renderTitle(state) {
  const route = RIVALS.map((rival, i) => `
    <div class="route-card ${i === 0 ? 'first' : ''}">
      ${rivalPortraitSVG(rival, 64)}
      <div class="route-name">${esc(rival.name)}</div>
      <div class="route-title">${esc(rival.title)}</div>
      <div class="route-stats">SKY ${rival.life} · DUEL ${i + 1}</div>
    </div>`).join('<div class="route-arrow">➤</div>');
  return `<div class="screen title-screen">
    <div class="title-kites">${['sun', 'pine', 'wave', 'crane'].map((s) => suitEmblemSVG(s, 44)).join('')}</div>
    <h1 class="game-title">GUSTWRIGHT</h1>
    <div class="game-subtitle">KITE DUEL OF THE THREE WINDS</div>
    <p class="title-pitch">Five rival kite-masters hold the festival sky. Each round they commit
      face-down and <b>telegraph their intent</b> — read it, counter it, chain your suits
      across three wind lanes, and cut their Sky to ribbons before they cut yours.</p>
    <div class="title-route">${route}</div>
    <div class="title-rules">
      <span><b>36 kites</b> · 4 suits · counter wheel +2</span>
      <span><b>3 lanes</b> · favoured suit +2, rotating every round</span>
      <span><b>4 combos</b> · chain, pair, skyline, perfect tension</span>
      <span><b>Draft a boon</b> after every duel you win</span>
    </div>
    <button class="btn start-btn" data-action="start">TAKE UP THE STRING <small>ENTER</small></button>
    <div class="keys-line title-keys">${KEY_HINTS}</div>
    ${state.ledger.length ? `<div class="ledger">Festival ledger: ${state.ledger.map((row) => `${esc(row.rival)} — <b>${row.result}</b>`).join(' · ')}</div>` : ''}
    ${bottomKitesHTML()}
  </div>`;
}

export function renderEnd(state) {
  const rival = RIVALS[state.rivalIndex];
  const won = state.phase === 'victory';
  const festivalWon = won && state.rivalIndex === RIVALS.length - 1;
  const headline = festivalWon ? 'MASTER OF THE FESTIVAL SKY' : won ? 'VICTORY — THE WIND IS YOURS' : 'DEFEAT — YOUR STRING IS CUT';
  const sub = festivalWon
    ? 'Anselm Gust bows. Thirty-one years of sky change hands in one afternoon.'
    : won
      ? `${rival.name} reels in a torn sail. Draft a boon, then face ${RIVALS[state.rivalIndex + 1].name}.`
      : `${rival.name} holds the sky. “${rival.taunt}”`;
  const draft = won && !festivalWon ? `<div class="draft-row">${state.draft.map((boon) => `
      <button class="boon-card" data-action="draft" data-kind="${boon.kind}">
        <span class="boon-label">${esc(boon.label)}</span>
        <span class="boon-detail">${esc(boon.detail)}</span>
        <span class="boon-cta">DRAFT THIS BOON</span></button>`).join('')}</div>` : '';
  const ledger = state.ledger.map((row) =>
    `<div class="ledger-row"><span>${esc(row.rival)}</span><b class="${row.result === 'VICTORY' ? 'win' : 'lose'}">${row.result}</b><span>${esc(row.detail)}</span></div>`).join('');
  return `<div class="screen end-screen ${won ? 'won' : 'lost'}">
    <div class="end-portrait">${rivalPortraitSVG(rival, 110)}</div>
    <h1 class="end-headline">${headline}</h1>
    <div class="end-sub">${esc(sub)}</div>
    <div class="end-scores">
      <span>YOUR SKY <b>${state.playerLife}</b></span>
      <span>ROUNDS <b>${state.round}</b></span>
      <span>RIVAL SKY <b>${state.rivalLife}</b></span>
      <span>DUELS WON <b>${state.ledger.filter((r) => r.result === 'VICTORY').length} / ${RIVALS.length}</b></span>
    </div>
    ${draft}
    <div class="ledger-box"><h2>FESTIVAL LEDGER</h2>${ledger}</div>
    ${won && !festivalWon ? '' : `<button class="btn start-btn" data-action="restart">${won ? 'FLY THE FESTIVAL AGAIN' : 'RESTRING AND RETRY'} <small>ENTER</small></button>`}
    ${bottomKitesHTML()}
  </div>`;
}
