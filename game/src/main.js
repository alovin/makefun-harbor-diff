// Harbor Ledger — Spot the Difference.
// Two copies of the harbor hang side by side; the right one has been
// quietly re-entered in the ledger with a few details changed. Find them
// all before the tide clock runs out.

import { LEVELS, PANEL_W, PANEL_H, panelOptions } from './levels.js';
import { drawScene } from './scene.js';
import { sound } from './audio.js';

const GAP = 24;
const LABEL_H = 34;
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
canvas.width = PANEL_W * 2 + GAP;
canvas.height = PANEL_H + LABEL_H;

const els = {
  levelName: document.getElementById('level-name'),
  found: document.getElementById('found-count'),
  left: document.getElementById('left-count'),
  timer: document.getElementById('timer'),
  score: document.getElementById('score'),
  streak: document.getElementById('streak'),
  hints: document.getElementById('hint-btn'),
  message: document.getElementById('message'),
  overlay: document.getElementById('overlay'),
  overlayCard: document.getElementById('overlay-card'),
  soundBtn: document.getElementById('sound-btn'),
  pauseBtn: document.getElementById('pause-btn'),
  levelTabs: [...document.querySelectorAll('[data-level]')],
};

const shot = new URLSearchParams(location.search).get('shot');
const SHOT_TIME = 1.35; // frozen animation phase for screenshots

const game = {
  state: 'title', // title | playing | paused | levelComplete | gameComplete | timeUp
  levelIndex: 0,
  found: new Set(),
  score: 0,
  streak: 0,
  bestStreak: 0,
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  timeLeft: 0,
  elapsed: 0,
  ripples: [], // {x, y, side, born}
  hintPulse: null, // {diff, born}
  crosshair: { x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  lastTickSecond: -1,
  totalFound: 0,
  startedAt: 0,
};

function level() {
  return LEVELS[game.levelIndex];
}

function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function setMessage(text, kind = '') {
  els.message.textContent = text;
  els.message.className = `message ${kind}`;
}

function updateHud() {
  const lv = level();
  const left = lv.diffs.length - game.found.size;
  els.levelName.textContent = `${game.levelIndex + 1}. ${lv.name}`;
  els.found.textContent = `${game.found.size} / ${lv.diffs.length}`;
  els.left.textContent = left === 1 ? '1 left' : `${left} left`;
  els.left.classList.toggle('urgent', left <= 2 && game.state === 'playing');
  els.timer.textContent = fmtTime(game.timeLeft);
  els.timer.classList.toggle('urgent', game.timeLeft <= 20 && game.state === 'playing');
  els.score.textContent = String(game.score);
  els.streak.textContent = game.streak >= 2 ? `Streak ×${game.streak}` : '';
  els.hints.textContent = `Hint (H) · ${game.hintsLeft}`;
  els.hints.disabled = game.hintsLeft <= 0 || game.state !== 'playing';
  els.pauseBtn.textContent = game.state === 'paused' ? 'Resume (P)' : 'Pause (P)';
  els.soundBtn.textContent = sound.enabled ? 'Sound on (M)' : 'Sound off (M)';
  els.levelTabs.forEach((tab, i) => tab.classList.toggle('active', i === game.levelIndex));
}

function startLevel(index, keepScore = true) {
  game.levelIndex = index;
  game.found = new Set();
  game.streak = 0;
  game.mistakes = 0;
  game.hintsLeft = level().hints;
  game.hintsUsed = 0;
  game.timeLeft = level().timeLimit;
  game.elapsed = 0;
  game.ripples = [];
  game.hintPulse = null;
  game.crosshair = { x: PANEL_W / 2, y: PANEL_H / 2, visible: false };
  game.lastTickSecond = -1;
  if (!keepScore) {
    game.score = 0;
    game.totalFound = 0;
    game.bestStreak = 0;
  }
  game.state = 'playing';
  hideOverlay();
  setMessage(`${level().name} — ${level().subtitle}. ${level().diffs.length} differences are hiding in the right-hand copy.`);
  updateHud();
}

function starsForLevel() {
  const penalty = game.mistakes + game.hintsUsed * 2;
  if (penalty <= 1) return 3;
  if (penalty <= 4) return 2;
  return 1;
}

function starRow(n) {
  return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
}

function showOverlay(html) {
  els.overlayCard.innerHTML = html;
  els.overlay.classList.add('show');
  const btn = els.overlayCard.querySelector('[data-action]');
  if (btn) btn.focus();
}

function hideOverlay() {
  els.overlay.classList.remove('show');
  els.overlayCard.innerHTML = '';
}

function showTitle() {
  game.state = 'title';
  showOverlay(`
    <p class="kicker">The harbor master's ledger</p>
    <h2>Harbor Ledger</h2>
    <p class="sub">Spot the Difference</p>
    <p>Two copies of the harbor hang side by side. Someone has re-entered
    the right-hand copy with a few details changed — a repainted buoy, a
    missing cat, a clock telling the wrong time.</p>
    <p>Click either picture where they disagree. Wrong guesses cost
    <strong>5 seconds</strong> and <strong>50 points</strong>. Three scenes,
    eight differences each.</p>
    <button class="primary" data-action="start">Open the ledger</button>
    <p class="keys">Mouse or arrows + Enter · H hint · P pause · R restart · M sound</p>
  `);
  updateHud();
}

function completeLevel() {
  const bonus = Math.round(game.timeLeft) * 2;
  game.score += bonus;
  const stars = starsForLevel();
  const isLast = game.levelIndex === LEVELS.length - 1;
  sound.complete();
  if (isLast) {
    game.state = 'gameComplete';
    const best = Number(localStorage.getItem('harbor-ledger-best') || 0);
    if (game.score > best) localStorage.setItem('harbor-ledger-best', String(game.score));
    showOverlay(`
      <p class="kicker">Ledger balanced</p>
      <h2>Harbor in order</h2>
      <p class="stars">${starRow(stars)}</p>
      <p>Every altered entry found across all three scenes.
      Time bonus <strong>+${bonus}</strong>.</p>
      <p class="big-score">Final score ${game.score}</p>
      <p>Best streak ×${Math.max(game.bestStreak, game.streak)} ·
      best score ${Math.max(best, game.score)}</p>
      <button class="primary" data-action="again">Play again</button>
      <p class="keys">Press N or Enter to play again</p>
    `);
  } else {
    game.state = 'levelComplete';
    showOverlay(`
      <p class="kicker">${level().name} complete</p>
      <h2>All ${level().diffs.length} found</h2>
      <p class="stars">${starRow(stars)}</p>
      <p>Finished with ${fmtTime(game.timeLeft)} to spare —
      time bonus <strong>+${bonus}</strong>. Score so far
      <strong>${game.score}</strong>.</p>
      <button class="primary" data-action="next">Next: ${LEVELS[game.levelIndex + 1].name}</button>
      <p class="keys">Press N for the next scene</p>
    `);
  }
  setMessage('Scene complete — every difference ringed in both copies.', 'good');
  updateHud();
}

function timeUp() {
  game.state = 'timeUp';
  const left = level().diffs.length - game.found.size;
  showOverlay(`
    <p class="kicker">The tide clock ran out</p>
    <h2>${left} still hiding</h2>
    <p>The harbor keeps its secrets this time. The unfound differences are
    ringed in grey so you can see what slipped past.</p>
    <button class="primary" data-action="retry">Try ${level().name} again</button>
    <p class="keys">Press R to retry</p>
  `);
  setMessage('Time up.', 'bad');
  updateHud();
}

function guess(px, py, side) {
  if (game.state !== 'playing') return;
  const lv = level();
  let best = null;
  let bestDist = Infinity;
  lv.diffs.forEach((d, i) => {
    if (game.found.has(i)) return;
    const dist = Math.hypot(px - d.x, py - d.y);
    if (dist <= d.r && dist < bestDist) {
      best = i;
      bestDist = dist;
    }
  });

  if (best !== null) {
    game.found.add(best);
    game.totalFound += 1;
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    const points = 150 + 25 * (game.streak - 1);
    game.score += points;
    if (game.hintPulse && game.hintPulse.index === best) game.hintPulse = null;
    sound.found(game.streak);
    setMessage(`✓ ${lv.diffs[best].label}  +${points}`, 'good');
    updateHud();
    if (game.found.size === lv.diffs.length) completeLevel();
  } else {
    game.mistakes += 1;
    game.streak = 0;
    game.score = Math.max(0, game.score - 50);
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.ripples.push({ x: px, y: py, side, born: performance.now() });
    sound.wrong();
    setMessage('✗ No difference there — −5s, −50 points.', 'bad');
    updateHud();
    if (game.timeLeft <= 0) timeUp();
  }
}

function useHint() {
  if (game.state !== 'playing' || game.hintsLeft <= 0) return;
  const remaining = level().diffs.map((d, i) => i).filter((i) => !game.found.has(i));
  if (!remaining.length) return;
  const index = remaining[Math.floor(Math.random() * remaining.length)];
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - 100);
  game.hintPulse = { index, born: performance.now() };
  sound.hint();
  setMessage('The ledger keeper taps a corner of the page… (−100 points)');
  updateHud();
}

function togglePause() {
  if (game.state === 'playing') {
    game.state = 'paused';
    showOverlay(`
      <p class="kicker">Paused</p>
      <h2>Tea break</h2>
      <p>The tide clock is holding still.</p>
      <button class="primary" data-action="resume">Back to the harbor</button>
      <p class="keys">Press P to resume</p>
    `);
  } else if (game.state === 'paused') {
    game.state = 'playing';
    hideOverlay();
  }
  updateHud();
}

// ---- drawing -------------------------------------------------------------

function drawPanelLabel(x, text, sub) {
  ctx.fillStyle = '#fdf3da';
  ctx.font = '700 15px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 4, LABEL_H / 2);
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(253,243,218,0.62)';
  ctx.font = 'italic 13px Georgia, "Times New Roman", serif';
  ctx.fillText(sub, x + 4 + w + 10, LABEL_H / 2 + 1);
}

function drawRing(x, y, r, number, color, now) {
  const pop = 1 + 0.06 * Math.sin(now / 280);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * pop, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.4;
  ctx.setLineDash([9, 5]);
  ctx.lineDashOffset = -now / 40;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x, y, r * pop + 3.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Number badge at the ring's shoulder.
  const bx = x + r * 0.72;
  const by = y - r * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 10, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#fff8ea';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), bx, by + 0.5);
  ctx.restore();
}

function draw(now) {
  const lv = level();
  const t = shot ? SHOT_TIME : now / 1000;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawPanelLabel(0, 'Original', 'as the harbor master painted it');
  drawPanelLabel(PANEL_W + GAP, 'Altered copy', 'someone has been editing');

  const sides = [
    { side: 'left', ox: 0 },
    { side: 'right', ox: PANEL_W + GAP },
  ];
  for (const { side, ox } of sides) {
    ctx.save();
    ctx.translate(ox, LABEL_H);
    // Frame shadow, then the scene, then a crisp border.
    ctx.fillStyle = 'rgba(10,25,38,0.35)';
    ctx.fillRect(4, 6, PANEL_W, PANEL_H);
    drawScene(ctx, lv, panelOptions(lv, side), t);
    ctx.strokeStyle = '#fdf3da';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, PANEL_W - 3, PANEL_H - 3);

    // Found differences are ringed in BOTH panels.
    let n = 0;
    lv.diffs.forEach((d, i) => {
      if (game.found.has(i)) {
        n += 1;
        drawRing(d.x, d.y, Math.max(20, d.r - 6), n, '#d64541', shot ? 0 : now);
      } else if (game.state === 'timeUp') {
        drawRing(d.x, d.y, Math.max(20, d.r - 6), '·', '#7d8a96', 0);
      }
    });

    // Hint pulse: expanding circles around one unfound difference.
    if (game.hintPulse && game.state === 'playing') {
      const d = lv.diffs[game.hintPulse.index];
      const age = shot ? 700 : now - game.hintPulse.born;
      if (age < 2400) {
        for (let k = 0; k < 3; k++) {
          const ph = ((age / 800) + k / 3) % 1;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 14 + ph * 46, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(233,180,76,${0.85 * (1 - ph)})`;
          ctx.lineWidth = 3.4;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(233,180,76,0.9)';
        ctx.fill();
      }
    }

    // Wrong-guess X ripples (only on the panel that was clicked).
    game.ripples = game.ripples.filter((r) => now - r.born < 750);
    for (const r of game.ripples) {
      if (r.side !== side) continue;
      const ph = (now - r.born) / 750;
      const s = 9 + ph * 7;
      ctx.save();
      ctx.globalAlpha = 1 - ph;
      ctx.strokeStyle = '#ff5964';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r.x - s, r.y - s);
      ctx.lineTo(r.x + s, r.y + s);
      ctx.moveTo(r.x + s, r.y - s);
      ctx.lineTo(r.x - s, r.y + s);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r.x, r.y, 12 + ph * 26, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,89,100,0.6)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    // Keyboard crosshair lives on the right panel.
    if (side === 'right' && game.crosshair.visible && game.state === 'playing') {
      const { x, y } = game.crosshair;
      ctx.save();
      ctx.strokeStyle = '#fdf3da';
      ctx.lineWidth = 2.2;
      ctx.shadowColor = 'rgba(10,25,38,0.8)';
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 24, y);
      ctx.lineTo(x - 7, y);
      ctx.moveTo(x + 7, y);
      ctx.lineTo(x + 24, y);
      ctx.moveTo(x, y - 24);
      ctx.lineTo(x, y - 7);
      ctx.moveTo(x, y + 7);
      ctx.lineTo(x, y + 24);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

// ---- loop ----------------------------------------------------------------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.state === 'playing' && !shot) {
    game.timeLeft -= dt;
    game.elapsed += dt;
    const whole = Math.ceil(game.timeLeft);
    if (whole !== game.lastTickSecond) {
      game.lastTickSecond = whole;
      if (whole <= 10 && whole > 0) sound.tick();
      updateHud();
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      timeUp();
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

// ---- input ---------------------------------------------------------------

canvas.addEventListener('pointerdown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const cx = (ev.clientX - rect.left) * scaleX;
  const cy = (ev.clientY - rect.top) * scaleY - LABEL_H;
  if (cy < 0 || cy > PANEL_H) return;
  if (cx <= PANEL_W) guess(cx, cy, 'left');
  else if (cx >= PANEL_W + GAP) guess(cx - PANEL_W - GAP, cy, 'right');
});

els.overlayCard.addEventListener('click', (ev) => {
  const action = ev.target.dataset && ev.target.dataset.action;
  if (!action) return;
  sound.click();
  if (action === 'start') startLevel(0, false);
  else if (action === 'next') startLevel(game.levelIndex + 1, true);
  else if (action === 'again') startLevel(0, false);
  else if (action === 'retry') startLevel(game.levelIndex, true);
  else if (action === 'resume') togglePause();
});

document.getElementById('hint-btn').addEventListener('click', useHint);
document.getElementById('pause-btn').addEventListener('click', () => { sound.click(); togglePause(); });
document.getElementById('restart-btn').addEventListener('click', () => { sound.click(); startLevel(game.levelIndex, true); });
els.soundBtn.addEventListener('click', () => { sound.toggle(); updateHud(); });
els.levelTabs.forEach((tab, i) => {
  tab.addEventListener('click', () => { sound.click(); startLevel(i, true); });
});

const MOVE_KEYS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
};

window.addEventListener('keydown', (ev) => {
  if (ev.code in MOVE_KEYS) {
    ev.preventDefault();
    if (game.state !== 'playing') return;
    const step = ev.shiftKey ? 26 : 13;
    const [dx, dy] = MOVE_KEYS[ev.code];
    game.crosshair.visible = true;
    game.crosshair.x = Math.min(PANEL_W - 6, Math.max(6, game.crosshair.x + dx * step));
    game.crosshair.y = Math.min(PANEL_H - 6, Math.max(6, game.crosshair.y + dy * step));
    return;
  }
  switch (ev.code) {
    case 'Enter':
    case 'Space': {
      ev.preventDefault();
      if (game.state === 'playing' && game.crosshair.visible) {
        guess(game.crosshair.x, game.crosshair.y, 'right');
      } else if (game.state === 'title') startLevel(0, false);
      else if (game.state === 'levelComplete') startLevel(game.levelIndex + 1, true);
      else if (game.state === 'gameComplete') startLevel(0, false);
      else if (game.state === 'timeUp') startLevel(game.levelIndex, true);
      break;
    }
    case 'KeyH':
      useHint();
      break;
    case 'KeyN':
      if (game.state === 'levelComplete') startLevel(game.levelIndex + 1, true);
      else if (game.state === 'gameComplete') startLevel(0, false);
      break;
    case 'KeyR':
      if (game.state !== 'title') startLevel(game.levelIndex, true);
      break;
    case 'KeyP':
    case 'Escape':
      togglePause();
      break;
    case 'KeyM':
      sound.toggle();
      updateHud();
      break;
    default:
      break;
  }
});

// ---- boot, including deterministic screenshot states ----------------------

function bootShot(name) {
  // Fixed, pleasing mid-game states for the dossier screenshots:
  // animations and the tide clock are frozen by the `shot` flag above.
  if (name === 'play') {
    startLevel(0, false);
    [0, 2, 5].forEach((i) => game.found.add(i));
    game.score = 475;
    game.streak = 3;
    game.timeLeft = 164;
    setMessage('✓ Buoy repainted green  +200', 'good');
  } else if (name === 'level2') {
    startLevel(1, false);
    [0, 3].forEach((i) => game.found.add(i));
    game.score = 1250;
    game.streak = 2;
    game.timeLeft = 141;
    setMessage('✓ Clock tower tells another time  +175', 'good');
  } else if (name === 'night') {
    startLevel(2, false);
    [0, 1, 4, 6].forEach((i) => game.found.add(i));
    game.score = 2375;
    game.streak = 4;
    game.timeLeft = 187;
    setMessage('✓ Boat lantern changed colour  +225', 'good');
  } else if (name === 'win') {
    startLevel(0, false);
    level().diffs.forEach((d, i) => game.found.add(i));
    game.score = 1425;
    game.streak = 8;
    game.bestStreak = 8;
    game.timeLeft = 96;
    game.mistakes = 0;
    completeLevel();
  } else {
    showTitle();
    return;
  }
  updateHud();
}

if (shot) {
  document.body.classList.add('shot');
  bootShot(shot);
}
else showTitle();
updateHud();
requestAnimationFrame(frame);
