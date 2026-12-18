// input-keys.js — keyboard play, equal to the mouse: 1-7 pick a kite from
// your hand, Q/W/E fly it to a lane, Space reveals, Z undoes, H asks for
// a hint, M mutes, Enter starts/continues. Every button on screen prints
// its key so the mapping is learned from the table itself.

export function bindKeys(handlers) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') { handlers.selectHand(Number(key) - 1); return; }
    if (key === 'q') handlers.flyToLane(0);
    else if (key === 'w') handlers.flyToLane(1);
    else if (key === 'e') handlers.flyToLane(2);
    else if (key === ' ') { event.preventDefault(); handlers.reveal(); }
    else if (key === 'z') handlers.undo();
    else if (key === 'h') handlers.hint();
    else if (key === 'm') handlers.mute();
    else if (key === 'enter') handlers.confirm();
    else if (key === 'escape') handlers.cancel();
  });
}

export const KEY_HINTS = 'Keys: 1–7 pick kite · Q W E fly to lane · Space reveal · Z undo · H hint · M mute';
