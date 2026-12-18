// animation-fx.js — feel, made visible: combo callout banners that stamp
// in, floating damage numbers, a burst of paper scraps where a lane is
// won, and the staged flip of the rival's face-down kites. Everything is
// transform/opacity only, and prefers-reduced-motion turns it into fades
// (the CSS media query) while the static labels stay behind.

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function stampBanner(stage, text, subtext, tone = 'gold') {
  const banner = document.createElement('div');
  banner.className = `stamp-banner tone-${tone}`;
  banner.innerHTML = `<div class="stamp-main"></div><div class="stamp-sub"></div>`;
  banner.querySelector('.stamp-main').textContent = text;
  banner.querySelector('.stamp-sub').textContent = subtext || '';
  stage.appendChild(banner);
  const life = reducedMotion() ? 900 : 1500;
  setTimeout(() => banner.classList.add('leaving'), life);
  setTimeout(() => banner.remove(), life + 450);
  return banner;
}

export function floatDamage(anchorEl, text, tone = 'hurt') {
  if (!anchorEl) return;
  const stage = anchorEl.closest('.stage');
  if (!stage) return;
  const stageRect = stage.getBoundingClientRect();
  const rect = anchorEl.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const el = document.createElement('div');
  el.className = `float-damage tone-${tone}`;
  el.textContent = text;
  el.style.left = `${(rect.left - stageRect.left) / scale + rect.width / scale / 2}px`;
  el.style.top = `${(rect.top - stageRect.top) / scale - 6}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), reducedMotion() ? 700 : 1400);
}

export function paperBurst(anchorEl, colors) {
  if (!anchorEl || reducedMotion()) return;
  const stage = anchorEl.closest('.stage');
  if (!stage) return;
  const stageRect = stage.getBoundingClientRect();
  const rect = anchorEl.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const cx = (rect.left - stageRect.left) / scale + rect.width / scale / 2;
  const cy = (rect.top - stageRect.top) / scale + rect.height / scale / 2;
  for (let i = 0; i < 16; i++) {
    const scrap = document.createElement('div');
    scrap.className = 'paper-scrap';
    scrap.style.background = colors[i % colors.length];
    scrap.style.left = `${cx}px`;
    scrap.style.top = `${cy}px`;
    const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
    const distance = 46 + Math.random() * 70;
    scrap.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    scrap.style.setProperty('--dy', `${Math.sin(angle) * distance - 26}px`);
    scrap.style.setProperty('--spin', `${(Math.random() * 540 - 270).toFixed(0)}deg`);
    stage.appendChild(scrap);
    setTimeout(() => scrap.remove(), 950);
  }
}

// Flip the rival's committed kites one lane at a time, left to right,
// so the reveal reads as a story instead of a spreadsheet changing.
export function stagedFlip(stage, onDone) {
  const backs = stage.querySelectorAll('.rival-zone .card.face-down');
  if (reducedMotion() || backs.length === 0) { onDone(); return; }
  backs.forEach((el, i) => {
    setTimeout(() => el.classList.add('flipping'), i * 160);
  });
  setTimeout(onDone, backs.length * 160 + 380);
}
