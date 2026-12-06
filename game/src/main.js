// Boot, input (keyboard + mouse + touch), HUD sync and the frame loop.
import { createState, step, startExpedition, fireScan, beginSurvey, chooseSurvey,
  chartedCount, nearestPlanet, surveyable, dockable } from './world.js';
import { GOAL_CHARTED, HOME } from './config.js';
import { draw } from './render.js';
import { ensureAudio, playEvent, toggleMute } from './audio.js';
import { clamp, lerp } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
let state = createState(Number(params.get('seed')) || 7);
let cam = { x: state.ship.x, y: state.ship.y };
let zoom = 1, particles = [], keys = new Set(), lastLog = '';

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

function reset() {
  state = createState(7 + Math.floor(Math.random() * 1000));
  particles = []; cam = { x: state.ship.x, y: state.ship.y }; zoom = 1;
  $('overlay').classList.add('hidden'); $('survey-card').classList.add('hidden');
  startExpedition(state);
}

function showOverlay(html) {
  const o = $('overlay'); o.innerHTML = html; o.classList.remove('hidden');
  const btn = $('start-btn');
  if (btn) btn.addEventListener('click', () => { ensureAudio(); reset(); });
}
function endOverlay(won) {
  const mins = Math.floor(state.time / 60), secs = Math.floor(state.time % 60);
  showOverlay(`
    <p class="eyebrow">${won ? 'EXPEDITION COMPLETE' : 'EXPEDITION LOST'}</p>
    <h1>${won ? 'THE CHART<br>IS HOME' : 'ADRIFT'}</h1>
    <p class="lede">${won
      ? 'Six suns have names, samples and stories now — and the Paper Lantern made it back.'
      : state.loseReason}</p>
    <ul class="rules">
      <li>Worlds charted: <b>${chartedCount(state)}/9</b></li>
      <li>Samples ${state.samples} · Credits ${state.credits} · Time ${mins}:${String(secs).padStart(2, '0')}</li>
      <li>Final score: <b>${state.score}</b></li>
    </ul>
    <button id="start-btn" type="button">Fly again</button>
    <p class="hint">Press R to restart at any time.</p>`);
}

function openSurvey(p) {
  $('survey-title').textContent = `${p.name} — ${p.kind}`;
  $('survey-text').textContent =
    `Your probes found ${p.find}.` + (p.hazard ? ` Landing stress will cost ${p.hazard} hull.` : '') +
    ' The hold can take one prize:';
  const labels = {
    samples: `◆ Collect samples (+${p.yields.samples}, worth ${p.yields.samples * 40} credits)`,
    fuel: `⛽ Skim fuel (+${p.yields.fuel})`,
    repair: `✚ Patch the hull (+${p.yields.repair})`,
  };
  $('survey-choices').innerHTML = ['samples', 'fuel', 'repair'].map((c, i) =>
    `<button class="choice" data-choice="${c}" type="button"><b>${i + 1}</b> · ${labels[c]}</button>`).join('');
  for (const b of document.querySelectorAll('.choice'))
    b.addEventListener('click', () => pickSurvey(b.dataset.choice));
  $('survey-card').classList.remove('hidden');
}
function pickSurvey(choice) {
  if (chooseSurvey(state, choice)) $('survey-card').classList.add('hidden');
}
function trySurvey() {
  ensureAudio();
  const r = beginSurvey(state);
  if (r && r !== 'docked') openSurvey(r);
}

addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  keys.add(k);
  ensureAudio();
  if (e.repeat) return;
  if (state.mode === 'title' && (k === 'enter' || k === ' ')) {
    $('overlay').classList.add('hidden'); startExpedition(state); return;
  }
  if (k === 'r') { reset(); return; }
  if (k === 'm') { toast(toggleMute() ? 'Sound off' : 'Sound on'); return; }
  if (k === 'p' || k === 'escape') {
    if (state.mode === 'playing') { state.mode = 'paused'; toast('Paused — P to resume'); }
    else if (state.mode === 'paused') state.mode = 'playing';
    return;
  }
  if (state.mode === 'survey' && ['1', '2', '3'].includes(k))
    pickSurvey(['samples', 'fuel', 'repair'][Number(k) - 1]);
  else if (k === ' ') fireScan(state);
  else if (k === 'e') trySurvey();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

canvas.addEventListener('pointerdown', e => {
  ensureAudio();
  if (state.mode === 'title') { $('overlay').classList.add('hidden'); startExpedition(state); return; }
  if (state.mode !== 'playing') return;
  state.waypoint = {
    x: cam.x + (e.clientX - innerWidth / 2) / zoom,
    y: cam.y + (e.clientY - innerHeight / 2) / zoom,
  };
});
addEventListener('wheel', e => {
  zoom = clamp(zoom * (e.deltaY < 0 ? 1.12 : 0.89), 0.42, 1.7);
}, { passive: true });
$('btn-scan').addEventListener('click', () => { ensureAudio(); fireScan(state); });
$('btn-survey').addEventListener('click', trySurvey);
$('btn-pause').addEventListener('click', () => {
  if (state.mode === 'playing') state.mode = 'paused';
  else if (state.mode === 'paused') state.mode = 'playing';
});
$('start-btn').addEventListener('click', () => {
  ensureAudio(); $('overlay').classList.add('hidden'); startExpedition(state);
});

let toastTimer = 0;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2400);
}

function inputVector() {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  return { x, y, boost: keys.has('shift'), brake: keys.has('control') || keys.has('c') };
}

function syncHud() {
  $('fuel-bar').style.width = clamp(state.fuel, 0, 100) + '%';
  $('hull-bar').style.width = clamp(state.hull, 0, 100) + '%';
  $('scan-bar').style.width = state.scanEnergy + '%';
  $('fuel-num').textContent = Math.ceil(state.fuel);
  $('hull-num').textContent = Math.ceil(state.hull);
  $('scan-num').textContent = Math.floor(state.scanEnergy);
  $('samples').textContent = state.samples;
  $('credits').textContent = state.credits;
  $('charted').textContent = `${chartedCount(state)}/9`;
  $('score').textContent = state.score;
  $('mission-bar').style.width = clamp(chartedCount(state) / GOAL_CHARTED * 100, 0, 100) + '%';
  $('objective').textContent = chartedCount(state) >= GOAL_CHARTED
    ? 'Chart complete — dock at Hearth Beacon (fly close, press E).'
    : `Chart ${GOAL_CHARTED} of the Nine Suns (${chartedCount(state)} done), then dock at Hearth Beacon.`;
  const n = nearestPlanet(state, true);
  $('nearest').textContent = state.flare > 0
    ? '⚠ SOLAR FLARE — shelter near a planet!'
    : n ? `Nearest signal: ${n.planet.name} · ${Math.max(0, Math.round(n.d))} km`
        : 'All nine suns charted.';
  const mins = Math.floor(state.time / 60), secs = Math.floor(state.time % 60);
  $('clock').textContent = `Sol ${1 + Math.floor(state.time / 180)} · ${mins}:${String(secs).padStart(2, '0')} · zoom ${zoom.toFixed(2)}×`;
  const logHtml = state.log.map(l => `<li>${l}</li>`).join('');
  if (logHtml !== lastLog) { $('log').innerHTML = logHtml; lastLog = logHtml; }

  const prompt = $('prompt');
  if (state.mode === 'playing' && dockable(state)) {
    prompt.textContent = 'Press E to dock at Hearth Beacon'; prompt.classList.remove('hidden');
  } else if (state.mode === 'playing' && surveyable(state)) {
    prompt.textContent = `Press E to survey ${surveyable(state).name}`; prompt.classList.remove('hidden');
  } else if (state.mode === 'paused') {
    prompt.textContent = 'Paused — press P to resume'; prompt.classList.remove('hidden');
  } else prompt.classList.add('hidden');
}

// Screenshot presets (?shot=cover|chart|survey|home): real game states, arranged
// so a still frame shows the expedition mid-flight. Normal play never uses them.
function applyShot(name) {
  const byId = id => state.planets.find(p => p.id === id);
  const chart = (id, note) => { const p = byId(id); p.charted = true; p.revealed = true;
    state.log.unshift(`<b>${p.name}</b> charted — ${note}`); };
  $('overlay').classList.add('hidden');
  startExpedition(state);
  if (name === 'cover') {
    chart('vesper', 'singing kelp forests under a violet dusk. Took samples (+3).');
    chart('moth', 'pale moths pollinating sky-orchards in the rings. Took repair (+16).');
    Object.assign(state, { fuel: 74, hull: 88, samples: 8, credits: 320, score: 1240, time: 214 });
    const p = byId('aurum'); p.revealed = true;
    state.ship = { x: p.x - 330, y: p.y + 190, vx: 190, vy: -95, angle: -0.46, thrust: 1 };
    state.waypoint = { x: p.x, y: p.y }; state.scanPulse = 0.55;
    cam = { x: state.ship.x + 120, y: state.ship.y - 40 }; zoom = 1.02;
  } else if (name === 'chart') {
    chart('vesper', 'singing kelp forests. Took fuel (+18).');
    chart('cinder', 'glass dunes that ring like bells. Took samples (+4).');
    chart('sable', 'a black ocean under kilometre ice. Took samples (+6).');
    Object.assign(state, { fuel: 58, hull: 79, samples: 13, credits: 520, score: 2380, time: 402 });
    const p = byId('hollow'); p.revealed = true;
    state.ship = { x: 1900, y: 1300, vx: 150, vy: 40, angle: 0.26, thrust: 1 };
    state.waypoint = { x: p.x, y: p.y };
    cam = { x: 1950, y: 1300 }; zoom = 0.46;
  } else if (name === 'survey') {
    chart('vesper', 'singing kelp forests. Took samples (+3).');
    chart('cinder', 'glass dunes that ring like bells. Took fuel (+26).');
    chart('moth', 'sky-orchards in the rings. Took samples (+5).');
    chart('sable', 'a black ocean under ice. Took repair (+12).');
    Object.assign(state, { fuel: 41, hull: 63, samples: 17, credits: 680, score: 3610, time: 588 });
    const p = byId('quiet');
    state.ship = { x: p.x - 150, y: p.y + 60, vx: 0, vy: 0, angle: -0.3, thrust: 0 };
    cam = { x: p.x - 60, y: p.y }; zoom = 1.05;
    beginSurvey(state); openSurvey(p);
  } else if (name === 'home') {
    for (const id of ['vesper', 'cinder', 'moth', 'sable', 'aurum', 'hollow'])
      chart(id, byId(id).find + '.');
    Object.assign(state, { fuel: 23, hull: 71, samples: 29, credits: 1160, score: 5420, time: 764 });
    state.ship = { x: HOME.x + 300, y: HOME.y - 150, vx: -170, vy: 80, angle: 2.7, thrust: 1 };
    state.waypoint = { x: HOME.x, y: HOME.y };
    cam = { x: HOME.x + 190, y: HOME.y - 60 }; zoom = 1.0;
  }
  state.log = state.log.slice(0, 7);
}
if (params.get('shot')) applyShot(params.get('shot'));

let prev = performance.now(), ended = false;
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  step(state, inputVector(), dt);
  for (const ev of state.events.splice(0)) playEvent(ev);
  if ((state.mode === 'won' || state.mode === 'lost') && !ended) {
    ended = true; endOverlay(state.mode === 'won');
  }
  if (state.mode === 'playing') ended = false;

  // Engine particles trail the ship while thrusting.
  if (state.ship.thrust > 0 && state.mode === 'playing') {
    for (let i = 0; i < 3; i++) particles.push({
      x: state.ship.x - Math.cos(state.ship.angle) * 20,
      y: state.ship.y - Math.sin(state.ship.angle) * 20,
      vx: -Math.cos(state.ship.angle) * 90 + (Math.random() - 0.5) * 40,
      vy: -Math.sin(state.ship.angle) * 90 + (Math.random() - 0.5) * 40,
      r: 3 + Math.random() * 4, life: 0.7,
      color: Math.random() < 0.5 ? '#ffb347' : '#6ee7ff',
    });
  }
  particles = particles.filter(p => (p.life -= dt) > 0);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; }

  if (!params.get('shot')) {
    cam.x = lerp(cam.x, state.ship.x + state.ship.vx * 0.35, 1 - Math.pow(0.001, dt));
    cam.y = lerp(cam.y, state.ship.y + state.ship.vy * 0.35, 1 - Math.pow(0.001, dt));
  }
  draw(ctx, state, { w: innerWidth, h: innerHeight, cam, zoom }, particles);
  syncHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
