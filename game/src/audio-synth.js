// audio-synth.js — all sound is synthesised with WebAudio: a plucked
// string per suit (each suit its own pitch), a paper snap on reveal, a
// rising arpeggio on a win, a falling one on a loss. No audio files.
// M toggles mute; nothing plays before the first user gesture.

import { SUITS } from './cards-data.js';

let context = null;
let muted = false;

function ensureContext() {
  if (muted) return null;
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function pluck(frequency, when = 0, length = 0.42, gainPeak = 0.16) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(frequency, start);
  osc.frequency.exponentialRampToValueAtTime(frequency * 0.985, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

function snap() {
  const ctx = ensureContext();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * 0.09);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2400;
  const gain = ctx.createGain();
  gain.gain.value = 0.22;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export const sound = {
  get muted() { return muted; },
  toggleMute() { muted = !muted; return muted; },
  select(card) { pluck(SUITS[card.suit].note, 0, 0.25, 0.08); },
  place(card) { pluck(SUITS[card.suit].note, 0, 0.5, 0.16); pluck(SUITS[card.suit].note * 2, 0.03, 0.3, 0.05); },
  takeBack() { pluck(330, 0, 0.2, 0.07); },
  reveal() { snap(); [392, 440, 523.25, 587.33].forEach((f, i) => pluck(f, i * 0.07, 0.5, 0.12)); },
  combo(step = 0) { pluck(659.25 * Math.pow(1.122, step), 0, 0.55, 0.15); },
  damage(big) { pluck(big ? 146.83 : 220, 0, 0.6, 0.18); if (big) snap(); },
  win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => pluck(f, i * 0.13, 0.8, 0.15)); },
  lose() { [440, 392, 329.63, 261.63].forEach((f, i) => pluck(f, i * 0.16, 0.8, 0.13)); },
  denied() { pluck(185, 0, 0.18, 0.09); },
};
