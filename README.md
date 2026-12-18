# gustwright-kite-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/TvvT0712-nb/gustwright-kite-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/TvvT0712-nb/gustwright-kite-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Gustwright — Kite Duel of the Three Winds.** A complete card game for the
[make.fun "Make the best card game" bounty](https://make.fun/bounty/best-card-game-20261218-0000):
five named rival kite-masters hold a festival sky, and you take it from them
one duel at a time.

## How it plays

- **36 drawn kite cards**, four suits told apart by colour *and* shape —
  Sun disc, Pine triangle, Wave crescent, Crane diamond — values 1–9,
  tension costs 1–3, Anchor 8s that cannot be countered, Gust Ace 9s that
  counter double.
- **The counter wheel** is printed on the table: Sun scorches Pine, Pine
  drinks Wave, Wave soaks Crane, Crane shades Sun. Countering earns +2
  per kite.
- **Three wind lanes** (Harbor Gale, Rooftop Drift, Festival Updraft),
  each favouring a suit for +2, rotating every round so no lane stays solved.
- **The rival commits face-down first and telegraphs it**: how many kites,
  where the weight sits, and what it read in your last round — it brings
  the suit that counters whatever you leaned on. Read it and counter back.
- **Four combo families** deal extra damage: Gust Chain (same suit in all
  3 lanes, +4), Crosswind Pair (same value in 2 lanes, +2), Skyline Sweep
  (win all 3 lanes, +5), Perfect Tension (spend every tension, +3).
- **Live projection** before you commit, a string-reader **hint** that
  searches every legal flight, **undo**, and a **boon draft** (choose 1 of
  3) after every duel you win. Lose, and your string is cut.
- Keyboard and mouse: 1–7 pick a kite, Q/W/E fly it to a lane, Space
  reveals, Z undoes, H hints, M mutes. Synthesised WebAudio plucks, one
  pitch per suit. No network requests, no libraries, no build step.

## Run it

Serve `game/` with any static server and open `index.html`, or open the
file directly in desktop Chrome. Demo states: `#cover`, `#title`,
`#victory`, `#defeat`.

Entry harness: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to `out/` and writes `out/dossier.json` via the kit's
`buildDossier`. Rules tests: `node --test tests/rules.test.mjs`.

## Layout

- `game/src/cards-data.js` — the 36 kites, suits, lanes
- `game/src/rules-combos.js` — counter wheel, lane scoring, combos, resolution
- `game/src/rival-ai.js` — telegraphed, adaptive rival commitments
- `game/src/campaign.js` — five rivals and the boon draft
- `game/src/table-render.js` — title, table, win/loss screens
- `game/src/card-art.js` — all artwork as inline SVG
- `game/src/animation-fx.js` — flips, stamp banners, paper bursts
- `game/src/audio-synth.js` — WebAudio suit plucks
- `game/src/input-keys.js` — keyboard play
- `game/src/main-game.js` — the state machine

MIT licensed. Built for make.fun.
