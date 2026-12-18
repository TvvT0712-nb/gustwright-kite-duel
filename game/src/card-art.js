// card-art.js — every picture in Gustwright is drawn here as inline SVG:
// the kite on each card (suit emblem + tail bows), the face-down card back,
// rival portraits, and the counter-wheel diagram. No image files, no network.

import { SUITS, SUIT_ORDER } from './cards-data.js';

export function suitEmblemSVG(suitKey, size = 22) {
  const suit = SUITS[suitKey];
  const shapes = {
    disc: `<circle cx="12" cy="12" r="8" fill="${suit.color}"/><circle cx="12" cy="12" r="3.4" fill="#fff8ea"/>`,
    triangle: `<path d="M12 3 L21 20 L3 20 Z" fill="${suit.color}"/><path d="M12 9 L16.5 20 L7.5 20 Z" fill="#fff8ea" opacity="0.55"/>`,
    crescent: `<path d="M20 15.5 A9 9 0 1 1 8.5 4 A7.2 7.2 0 1 0 20 15.5 Z" fill="${suit.color}"/>`,
    diamond: `<path d="M12 2 L21 12 L12 22 L3 12 Z" fill="${suit.color}"/><path d="M12 7 L16.5 12 L12 17 L7.5 12 Z" fill="#fff8ea" opacity="0.6"/>`,
  };
  return `<svg class="emblem" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${shapes[suit.shape]}</svg>`;
}

// A drawn kite: diamond sail in the suit colour, cream inner sail, the
// suit emblem at its heart, spar lines, and a bow tail whose bow count
// grows with the card's value — strength you can see before you read it.
export function kiteArtSVG(card) {
  const suit = SUITS[card.suit];
  const bows = Math.min(2 + Math.floor(card.value / 3), 5);
  let tail = '';
  for (let i = 0; i < bows; i++) {
    const y = 74 + i * 9;
    const sway = i % 2 === 0 ? 5 : -5;
    tail += `<path d="M50 ${y - 4} q ${sway} 5 0 9" stroke="${suit.deep}" stroke-width="1.6" fill="none"/>`
      + `<path d="M${50 + sway} ${y} l -6 -3.4 v 6.8 Z M${50 + sway} ${y} l 6 -3.4 v 6.8 Z" fill="${i % 2 ? '#fff8ea' : suit.color}" stroke="${suit.deep}" stroke-width="0.8"/>`;
  }
  const rays = card.kind === 'gust-ace'
    ? '<g stroke="#e8a90c" stroke-width="2.4" stroke-linecap="round"><path d="M14 14 l-6 -6"/><path d="M86 14 l6 -6"/><path d="M50 4 V-2"/></g>'
    : '';
  return `<svg class="kite-art" viewBox="0 0 100 118" aria-hidden="true">${rays}`
    + `<path d="M50 4 L86 40 L50 76 L14 40 Z" fill="${suit.color}" stroke="${suit.deep}" stroke-width="2.4"/>`
    + `<path d="M50 14 L76 40 L50 66 L24 40 Z" fill="#fff8ea" opacity="0.92"/>`
    + `<path d="M50 4 V76 M14 40 H86" stroke="${suit.deep}" stroke-width="1.3" opacity="0.55"/>`
    + `<g transform="translate(33 23) scale(1.42)">${suitEmblemSVG(card.suit, 24)}</g>`
    + `${tail}</svg>`;
}

// Face-down rival kite: deep indigo sail, gold string cross, one cream bow.
export function cardBackSVG() {
  return `<svg class="kite-art" viewBox="0 0 100 118" aria-hidden="true">`
    + `<path d="M50 4 L86 40 L50 76 L14 40 Z" fill="#2c2a5e" stroke="#17143d" stroke-width="2.4"/>`
    + `<path d="M50 14 L76 40 L50 66 L24 40 Z" fill="#3b3778"/>`
    + `<path d="M50 4 V76 M14 40 H86" stroke="#e8c766" stroke-width="1.6" opacity="0.8"/>`
    + `<circle cx="50" cy="40" r="7" fill="none" stroke="#e8c766" stroke-width="2"/>`
    + `<path d="M50 76 q 6 8 0 14 q -6 6 0 12" stroke="#17143d" stroke-width="1.8" fill="none"/>`
    + `<path d="M50 96 l -7 -4 v 8 Z M50 96 l 7 -4 v 8 Z" fill="#e8c766" stroke="#17143d" stroke-width="0.8"/></svg>`;
}

// Rival portrait: a festival flyer in profile-ish front view — skin disc,
// hat by rival, scarf in the rival's hue, and a tiny kite on a string.
export function rivalPortraitSVG(rival, size = 54) {
  const hats = {
    cap: `<path d="M18 26 a14 12 0 0 1 28 0 Z" fill="${rival.hue}"/><rect x="14" y="24" width="36" height="5" rx="2.5" fill="${rival.hue}"/>`,
    scarf: `<path d="M16 30 a16 14 0 0 1 32 0 l0 8 -32 0 Z" fill="${rival.hue}"/><circle cx="32" cy="14" r="4" fill="#fff8ea"/>`,
    tricorn: `<path d="M10 28 Q32 8 54 28 Q32 20 10 28 Z" fill="#26324a"/><rect x="24" y="14" width="16" height="10" rx="3" fill="#26324a"/>`,
    twin: `<circle cx="19" cy="20" r="7.5" fill="${rival.hue}"/><circle cx="45" cy="20" r="7.5" fill="${rival.hue}"/><path d="M18 27 a14 12 0 0 1 28 0 Z" fill="${rival.hue}"/>`,
    crown: `<path d="M18 24 L22 10 L29 19 L32 8 L36 19 L43 10 L46 24 Z" fill="#e8a90c" stroke="#9a6a03" stroke-width="1.4"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">`
    + `<circle cx="32" cy="32" r="30" fill="#ffe9c4"/><circle cx="32" cy="32" r="30" fill="none" stroke="${rival.hue}" stroke-width="3"/>`
    + `<circle cx="32" cy="34" r="14" fill="#f2c79b"/>`
    + hats[rival.hat]
    + `<circle cx="27" cy="34" r="1.9" fill="#26324a"/><circle cx="37" cy="34" r="1.9" fill="#26324a"/>`
    + `<path d="M27 41 Q32 44.5 37 41" stroke="#26324a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
    + `<path d="M16 58 Q32 48 48 58 L48 64 L16 64 Z" fill="${rival.hue}"/>`
    + `<path d="M48 44 q 6 -8 12 -10" stroke="#26324a" stroke-width="1.2" fill="none"/>`
    + `<path d="M60 26 l4 6 -4 6 -4 -6 Z" fill="#c73e5a" stroke="#7c1f36"/></svg>`;
}

// The counter wheel: four suit emblems on a ring, arrows running
// Sun → Pine → Wave → Crane → Sun, each arrow labelled with its verb.
export function counterWheelSVG() {
  const spots = { sun: [50, 12], pine: [88, 50], wave: [50, 88], crane: [12, 50] };
  let out = `<svg class="wheel" viewBox="0 0 100 100" aria-hidden="true">`
    + `<circle cx="50" cy="50" r="38" fill="none" stroke="#26324a" stroke-width="1.6" stroke-dasharray="3 4"/>`;
  const arcs = [
    ['M62 16 A38 38 0 0 1 84 38', 'scorches'],
    ['M84 62 A38 38 0 0 1 62 84', 'drinks'],
    ['M38 84 A38 38 0 0 1 16 62', 'soaks'],
    ['M16 38 A38 38 0 0 1 38 16', 'shades'],
  ];
  for (const [d] of arcs) {
    out += `<path d="${d}" fill="none" stroke="#c73e5a" stroke-width="2.2" marker-end="url(#gw-arrow)"/>`;
  }
  out += `<defs><marker id="gw-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#c73e5a"/></marker></defs>`;
  for (const key of SUIT_ORDER) {
    const [x, y] = spots[key];
    out += `<circle cx="${x}" cy="${y}" r="13" fill="#fff8ea" stroke="${SUITS[key].color}" stroke-width="2.4"/>`
      + `<g transform="translate(${x - 9} ${y - 9}) scale(0.75)">${suitEmblemSVG(key, 24)}</g>`;
  }
  out += `<text x="50" y="47" text-anchor="middle" font-size="8.5" font-weight="800" fill="#26324a">COUNTER</text>`
    + `<text x="50" y="57" text-anchor="middle" font-size="8.5" font-weight="800" fill="#26324a">+2 EACH</text></svg>`;
  return out;
}
