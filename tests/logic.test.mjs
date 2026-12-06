// Headless logic tests: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, step, startExpedition, fireScan, beginSurvey,
  chooseSurvey, chartedCount, dockable } from '../game/src/world.js';
import { HOME } from '../game/src/config.js';

function playing() { const s = createState(7); startExpedition(s); return s; }

test('thrust moves the ship and burns fuel', () => {
  const s = playing(); const x0 = s.ship.x, f0 = s.fuel;
  for (let i = 0; i < 60; i++) step(s, { x: 1, y: 0 }, 1 / 60);
  assert.ok(s.ship.x > x0 + 20, `moved to ${s.ship.x}`);
  assert.ok(s.fuel < f0 - 1, `fuel ${s.fuel}`);
});

test('scan costs energy and locks a waypoint', () => {
  const s = playing();
  const p = fireScan(s);
  assert.ok(p && p.revealed && s.waypoint);
  assert.equal(s.scanEnergy, 70);
});

test('survey choice grants one yield, charts the world, logs it', () => {
  const s = playing();
  const p = s.planets[0];
  s.ship.x = p.x + p.r + 40; s.ship.y = p.y;
  assert.equal(beginSurvey(s), p);
  const samples0 = s.samples;
  assert.equal(chooseSurvey(s, 'samples'), true);
  assert.equal(s.samples, samples0 + p.yields.samples);
  assert.equal(chartedCount(s), 1);
  assert.equal(s.mode, 'playing');
  assert.match(s.log[0], new RegExp(p.name));
});

test('asteroid impact costs hull', () => {
  const s = playing();
  const a = s.asteroids[0];
  a.x = s.ship.x + 5; a.y = s.ship.y; a.vx = a.vy = 0;
  s.ship.vx = 200;
  step(s, { x: 0, y: 0 }, 1 / 60);
  assert.ok(s.hull < 100, `hull ${s.hull}`);
});

test('fuel cache refuels on contact', () => {
  const s = playing(); s.fuel = 40;
  const c = s.caches[0]; c.x = s.ship.x; c.y = s.ship.y;
  step(s, { x: 0, y: 0 }, 1 / 60);
  assert.ok(c.taken && s.fuel > 40);
});

test('docking with six charted worlds wins; empty tank loses', () => {
  const s = playing();
  for (let i = 0; i < 6; i++) s.planets[i].charted = true;
  s.ship.x = HOME.x + 40; s.ship.y = HOME.y;
  assert.equal(dockable(s), true);
  assert.equal(beginSurvey(s), 'docked');
  assert.equal(s.mode, 'won');
  assert.ok(s.score > 0);

  const t = playing(); t.fuel = 0.01;
  for (let i = 0; i < 30 && t.mode === 'playing'; i++) step(t, { x: 1, y: 0 }, 1 / 60);
  assert.equal(t.mode, 'lost');
});

test('paused / title states do not advance', () => {
  const s = createState(7);
  step(s, { x: 1, y: 0 }, 1);
  assert.equal(s.time, 0);
});

test('scan refuses when energy is below its cost', () => {
  const s = playing(); s.scanEnergy = 29;
  assert.equal(fireScan(s), null);
  assert.equal(s.scanEnergy, 29);
  assert.equal(s.waypoint, null);
});

test('docking is refused before six worlds are charted', () => {
  const s = playing();
  for (let i = 0; i < 5; i++) s.planets[i].charted = true;
  s.ship.x = HOME.x + 40; s.ship.y = HOME.y;
  assert.equal(dockable(s), false);
  assert.notEqual(beginSurvey(s), 'docked');
  assert.equal(s.mode, 'playing');
});

test('an unknown survey choice changes nothing', () => {
  const s = playing();
  const p = s.planets[0];
  s.ship.x = p.x + p.r + 40; s.ship.y = p.y;
  assert.equal(beginSurvey(s), p);
  assert.equal(chooseSurvey(s, 'gold'), false);
  assert.equal(p.charted, false);
  assert.equal(s.mode, 'survey');
});
