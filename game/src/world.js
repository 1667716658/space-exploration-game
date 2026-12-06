// Pure expedition logic: ship physics, resources, surveys, hazards, win and loss.
// No DOM here, so tests/logic.test.mjs can drive the same code the browser runs.
import { PLANETS, HOME, WORLD, GOAL_CHARTED, NEBULAE } from './config.js';
import { makeRng, clamp, dist } from './random.js';

export function createState(seed = 7) {
  const rng = makeRng(seed);
  const asteroids = Array.from({ length: 110 }, () => ({
    x: 200 + rng() * (WORLD.w - 400), y: 160 + rng() * (WORLD.h - 320),
    vx: (rng() - 0.5) * 26, vy: (rng() - 0.5) * 26,
    r: 10 + rng() * 26, rot: rng() * 6.28, spin: (rng() - 0.5) * 0.8,
    seed: rng() * 100,
  }));
  const caches = Array.from({ length: 14 }, () => ({
    x: 300 + rng() * (WORLD.w - 600), y: 260 + rng() * (WORLD.h - 520),
    fuel: 12 + Math.round(rng() * 10), taken: false,
  }));
  return {
    mode: 'title', // title | playing | survey | paused | won | lost
    time: 0, seed,
    ship: { x: HOME.x + 130, y: HOME.y - 40, vx: 0, vy: 0, angle: -0.4, thrust: 0 },
    fuel: 100, hull: 100, scanEnergy: 100, samples: 0, credits: 0, score: 0,
    planets: PLANETS.map(p => ({ ...p, charted: false, revealed: false })),
    asteroids, caches, waypoint: null, scanPulse: 0, flareIn: 55, flare: 0,
    hurtCooldown: 0, surveyPlanet: null, loseReason: '',
    log: ['<b>Hearth Beacon</b> — chart six suns and bring the map home.'],
    events: [],
  };
}

export const chartedCount = s => s.planets.filter(p => p.charted).length;
export function nearestPlanet(s, onlyUncharted = false) {
  let best = null;
  for (const p of s.planets) {
    if (onlyUncharted && p.charted) continue;
    const d = dist(s.ship, p) - p.r;
    if (!best || d < best.d) best = { planet: p, d };
  }
  return best;
}
export function dockable(s) {
  return dist(s.ship, HOME) < HOME.r + 95 && chartedCount(s) >= GOAL_CHARTED;
}
export function surveyable(s) {
  const n = nearestPlanet(s, true);
  return n && n.d < 120 ? n.planet : null;
}

function addLog(s, html) { s.log.unshift(html); s.log = s.log.slice(0, 7); }
function emit(s, type) { s.events.push(type); }

export function startExpedition(s) {
  if (s.mode === 'title') { s.mode = 'playing'; emit(s, 'start'); }
}

export function fireScan(s) {
  if (s.mode !== 'playing' || s.scanEnergy < 30) return null;
  s.scanEnergy -= 30; s.scanPulse = 1;
  const n = nearestPlanet(s, true);
  if (n) {
    n.planet.revealed = true;
    s.waypoint = { x: n.planet.x, y: n.planet.y };
    addLog(s, `<b>Scan</b> — signal locked: ${n.planet.name}, ${Math.round(n.d)} km out.`);
    emit(s, 'scan');
    return n.planet;
  }
  emit(s, 'scan');
  return null;
}

export function beginSurvey(s) {
  if (s.mode !== 'playing') return null;
  if (dockable(s)) { winExpedition(s); return 'docked'; }
  const p = surveyable(s);
  if (!p) return null;
  s.mode = 'survey'; s.surveyPlanet = p; s.waypoint = null;
  emit(s, 'survey-open');
  return p;
}

// choice: 'samples' | 'fuel' | 'repair' — the other two yields are left behind.
export function chooseSurvey(s, choice) {
  const p = s.surveyPlanet;
  if (s.mode !== 'survey' || !p || !(choice in p.yields)) return false;
  p.charted = true; p.revealed = true;
  const amount = p.yields[choice];
  if (choice === 'samples') { s.samples += amount; s.credits += amount * 40; }
  if (choice === 'fuel') s.fuel = clamp(s.fuel + amount, 0, 120);
  if (choice === 'repair') s.hull = clamp(s.hull + amount, 0, 100);
  if (p.hazard) s.hull = clamp(s.hull - p.hazard, 0, 100);
  s.score += 300 + amount * 15 + Math.round(dist(HOME, p) / 12);
  addLog(s, `<b>${p.name}</b> charted — ${p.find}. Took ${choice} (+${amount}).`);
  s.surveyPlanet = null; s.mode = 'playing';
  emit(s, 'discovery');
  if (chartedCount(s) >= GOAL_CHARTED)
    addLog(s, '<b>Chart complete</b> — return to Hearth Beacon and dock (E).');
  checkLoss(s);
  return true;
}

export function winExpedition(s) {
  s.mode = 'won';
  s.score += Math.round(s.fuel * 4 + s.hull * 3 + s.samples * 25);
  addLog(s, '<b>Hearth Beacon</b> — the chart is home. The Lantern Reach has names now.');
  emit(s, 'win');
}

function checkLoss(s) {
  if (s.mode === 'won' || s.mode === 'lost') return;
  if (s.hull <= 0) { s.mode = 'lost'; s.loseReason = 'The hull gave way among the shoals.'; emit(s, 'lose'); }
  else if (s.fuel <= 0) { s.mode = 'lost'; s.loseReason = 'Out of fuel, drifting between unnamed suns.'; emit(s, 'lose'); }
}

// input: {x, y} thrust direction in [-1,1], boost, brake booleans.
export function step(s, input, dt) {
  if (s.mode !== 'playing') return s;
  s.time += dt;
  const ship = s.ship;
  let ix = input.x || 0, iy = input.y || 0;

  // Autopilot toward a clicked course or a scan lock.
  if (ix === 0 && iy === 0 && s.waypoint) {
    const dx = s.waypoint.x - ship.x, dy = s.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 70) s.waypoint = null;
    else { ix = dx / d; iy = dy / d; }
  } else if (ix !== 0 || iy !== 0) s.waypoint = null;

  const mag = Math.min(1, Math.hypot(ix, iy));
  const thrusting = mag > 0.05 && s.fuel > 0;
  ship.thrust = thrusting ? mag * (input.boost ? 1.7 : 1) : 0;
  if (thrusting) {
    const power = input.boost ? 300 : 185;
    ship.vx += (ix / (mag || 1)) * power * mag * dt;
    ship.vy += (iy / (mag || 1)) * power * mag * dt;
    s.fuel -= dt * (input.boost ? 4.6 : 2.1) * mag;
    ship.angle = Math.atan2(iy, ix);
  }
  if (input.brake) { ship.vx *= Math.pow(0.12, dt); ship.vy *= Math.pow(0.12, dt); }

  // Nebula drag and planetary gravity make routes a decision, not a straight line.
  let drag = 0.10;
  for (const n of NEBULAE) if (dist(ship, n) < n.r) drag = 0.55;
  ship.vx *= Math.pow(1 - drag, dt); ship.vy *= Math.pow(1 - drag, dt);
  for (const p of s.planets) {
    const dx = p.x - ship.x, dy = p.y - ship.y, d = Math.hypot(dx, dy);
    if (d > p.r + 26 && d < p.r + 300) {
      const pull = 9000 / (d * d) * dt;
      ship.vx += dx / d * pull * 60; ship.vy += dy / d * pull * 60;
    }
    if (d < p.r + 16) { // soft hull scrape, push back out
      ship.x = p.x - dx / d * (p.r + 16); ship.y = p.y - dy / d * (p.r + 16);
      ship.vx *= 0.4; ship.vy *= 0.4;
    }
  }

  const speed = Math.hypot(ship.vx, ship.vy), maxSpeed = input.boost ? 430 : 320;
  if (speed > maxSpeed) { ship.vx *= maxSpeed / speed; ship.vy *= maxSpeed / speed; }
  ship.x = clamp(ship.x + ship.vx * dt, 40, WORLD.w - 40);
  ship.y = clamp(ship.y + ship.vy * dt, 40, WORLD.h - 40);
  if (speed > 24 && !thrusting) ship.angle = Math.atan2(ship.vy, ship.vx);

  // Asteroids drift, bounce the ship and cost hull on a hard hit.
  s.hurtCooldown = Math.max(0, s.hurtCooldown - dt);
  for (const a of s.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.spin * dt;
    if (a.x < 30 || a.x > WORLD.w - 30) a.vx *= -1;
    if (a.y < 30 || a.y > WORLD.h - 30) a.vy *= -1;
    const d = dist(ship, a);
    if (d < a.r + 15 && s.hurtCooldown === 0) {
      const hit = Math.round(clamp(speed / 14, 3, 16));
      s.hull -= hit; s.hurtCooldown = 0.9;
      ship.vx = (ship.x - a.x) / (d || 1) * 150;
      ship.vy = (ship.y - a.y) / (d || 1) * 150;
      addLog(s, `<b>Impact</b> — asteroid strike, hull −${hit}.`);
      emit(s, 'hit');
    }
  }

  for (const c of s.caches) {
    if (!c.taken && dist(ship, c) < 42) {
      c.taken = true; s.fuel = clamp(s.fuel + c.fuel, 0, 120); s.score += 60;
      addLog(s, `<b>Fuel cache</b> recovered (+${c.fuel} fuel).`);
      emit(s, 'cache');
    }
  }

  // Solar flares: telegraphed, then hull drains unless sheltered near a planet.
  s.flareIn -= dt;
  if (s.flareIn <= 0 && s.flare === 0) {
    s.flare = 6; s.flareIn = 70;
    addLog(s, '<b>Solar flare</b> — shelter in a planet\'s shadow!');
    emit(s, 'flare');
  }
  if (s.flare > 0) {
    s.flare -= dt;
    const sheltered = s.planets.some(p => dist(ship, p) < p.r + 150);
    if (!sheltered) s.hull -= dt * 2.2;
  }

  s.scanEnergy = clamp(s.scanEnergy + dt * 7, 0, 100);
  s.scanPulse = Math.max(0, s.scanPulse - dt * 0.45);
  s.fuel = clamp(s.fuel, 0, 120); s.hull = clamp(s.hull, 0, 100);
  checkLoss(s);
  return s;
}
