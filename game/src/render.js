// Canvas renderer: parallax starfield, nebulae, ringed planets, the Paper Lantern,
// scan pulses, course lines and flare light. All art is drawn in code — no assets.
import { HOME, WORLD, NEBULAE } from './config.js';
import { makeRng, clamp } from './random.js';

const stars = [];
{
  const rng = makeRng(99);
  for (let i = 0; i < 520; i++)
    stars.push({ x: rng() * WORLD.w, y: rng() * WORLD.h, r: 0.6 + rng() * 1.9,
      tw: rng() * 6.28, layer: 0.35 + rng() * 0.65 });
}

export function draw(ctx, s, view, particles) {
  const { w, h, cam, zoom } = view;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#070d24'); g.addColorStop(0.55, '#050914'); g.addColorStop(1, '#0b1030');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  const toX = x => (x - cam.x) * zoom + w / 2;
  const toY = y => (y - cam.y) * zoom + h / 2;

  // Parallax stars.
  for (const st of stars) {
    const x = ((st.x - cam.x * st.layer) * zoom % (w + 40) + w + 40) % (w + 40) - 20;
    const y = ((st.y - cam.y * st.layer) * zoom % (h + 40) + h + 40) % (h + 40) - 20;
    const a = 0.45 + 0.4 * Math.sin(s.time * 1.6 + st.tw);
    ctx.globalAlpha = a; ctx.fillStyle = '#dfeaff';
    ctx.beginPath(); ctx.arc(x, y, st.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Nebulae with names, so the map reads as places.
  for (const n of NEBULAE) {
    const x = toX(n.x), y = toY(n.y), r = n.r * zoom;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, n.color); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(190,215,255,0.5)';
    ctx.font = `italic ${Math.max(12, 17 * zoom)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.fillText(n.name, x, y - r * 0.55);
  }

  // Faint chart grid.
  ctx.strokeStyle = 'rgba(110,160,230,0.07)'; ctx.lineWidth = 1;
  for (let gx = 0; gx <= WORLD.w; gx += 400) {
    ctx.beginPath(); ctx.moveTo(toX(gx), toY(0)); ctx.lineTo(toX(gx), toY(WORLD.h)); ctx.stroke();
  }
  for (let gy = 0; gy <= WORLD.h; gy += 400) {
    ctx.beginPath(); ctx.moveTo(toX(0), toY(gy)); ctx.lineTo(toX(WORLD.w), toY(gy)); ctx.stroke();
  }

  drawHome(ctx, s, toX, toY, zoom);
  for (const p of s.planets) drawPlanet(ctx, s, p, toX, toY, zoom);

  // Fuel caches.
  for (const c of s.caches) {
    if (c.taken) continue;
    const x = toX(c.x), y = toY(c.y) + Math.sin(s.time * 2 + c.x) * 3;
    ctx.fillStyle = '#ffb347'; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x - 7, y - 9, 14, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a1802'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('F', x, y + 4);
  }

  // Asteroids.
  for (const a of s.asteroids) {
    const x = toX(a.x), y = toY(a.y), r = a.r * zoom;
    if (x < -60 || y < -60 || x > w + 60 || y > h + 60) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a.rot);
    ctx.fillStyle = '#5a6274'; ctx.strokeStyle = '#9aa7bd'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = i / 8 * 6.283, rr = r * (0.72 + 0.28 * Math.sin(a.seed + i * 2.7));
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.arc(r * 0.25, r * 0.1, r * 0.22, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  // Course line to the waypoint.
  if (s.waypoint) {
    ctx.strokeStyle = 'rgba(110,231,255,0.75)'; ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]); ctx.lineDashOffset = -s.time * 40;
    ctx.beginPath(); ctx.moveTo(toX(s.ship.x), toY(s.ship.y));
    ctx.lineTo(toX(s.waypoint.x), toY(s.waypoint.y)); ctx.stroke();
    ctx.setLineDash([]);
    const x = toX(s.waypoint.x), y = toY(s.waypoint.y);
    ctx.strokeStyle = '#6ee7ff';
    ctx.beginPath(); ctx.arc(x, y, 14 + 4 * Math.sin(s.time * 4), 0, 6.29); ctx.stroke();
  }

  // Scan pulse.
  if (s.scanPulse > 0) {
    const r = (1 - s.scanPulse) * 900 * zoom;
    ctx.strokeStyle = `rgba(110,231,255,${s.scanPulse * 0.8})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(toX(s.ship.x), toY(s.ship.y), r, 0, 6.29); ctx.stroke();
  }

  // Engine particles.
  for (const pt of particles) {
    ctx.globalAlpha = clamp(pt.life, 0, 1) * 0.85;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(toX(pt.x), toY(pt.y), pt.r * zoom, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawShip(ctx, s, toX, toY, zoom);

  // Solar flare wash.
  if (s.flare > 0) {
    ctx.fillStyle = `rgba(255,150,60,${0.10 + 0.05 * Math.sin(s.time * 9)})`;
    ctx.fillRect(0, 0, w, h);
  }
  // Vignette.
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, h);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
}

function drawPlanet(ctx, s, p, toX, toY, zoom) {
  const x = toX(p.x), y = toY(p.y), r = p.r * zoom;
  // Orbit / survey ring.
  ctx.strokeStyle = p.charted ? 'rgba(89,242,200,0.55)' : 'rgba(150,200,255,0.28)';
  ctx.lineWidth = p.charted ? 2.5 : 1.5;
  ctx.setLineDash(p.charted ? [] : [5, 7]);
  ctx.beginPath(); ctx.arc(x, y, r + 26 * zoom, 0, 6.29); ctx.stroke();
  ctx.setLineDash([]);
  if (p.ring) {
    ctx.strokeStyle = 'rgba(255,233,168,0.65)'; ctx.lineWidth = Math.max(2, 7 * zoom);
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.65, r * 0.42, -0.35, 0, 6.29); ctx.stroke();
  }
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, p.hue); g.addColorStop(1, p.deep);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  // Surface bands and craters, seeded per planet.
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.clip();
  ctx.globalAlpha = 0.22; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    const yy = y - r + (i + 0.5) * r / 2 + Math.sin(p.x + i) * 6;
    ctx.beginPath(); ctx.ellipse(x, yy, r, r * 0.16, 0.12, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#000000';
  const rng = makeRng(Math.round(p.x));
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(x + (rng() - 0.5) * r * 1.4, y + (rng() - 0.5) * r * 1.4, 3 + rng() * r * 0.14, 0, 6.29);
    ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
  // Name plate.
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.max(13, 19 * zoom)}px Georgia, serif`;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const label = p.charted ? `${p.name} ✓` : p.revealed ? p.name : `${p.name} ?`;
  const tw = ctx.measureText(label).width + 18;
  ctx.beginPath(); ctx.roundRect(x - tw / 2, y + r + 12, tw, 28, 8); ctx.fill();
  ctx.fillStyle = p.charted ? '#8ff5d2' : '#ffe9a8';
  ctx.fillText(label, x, y + r + 33);
  ctx.font = `${Math.max(11, 13 * zoom)}px sans-serif`; ctx.fillStyle = 'rgba(207,228,255,0.9)';
  ctx.fillText(p.kind, x, y + r + 56);
}

function drawHome(ctx, s, toX, toY, zoom) {
  const x = toX(HOME.x), y = toY(HOME.y);
  const pulse = 1 + 0.08 * Math.sin(s.time * 2.4);
  ctx.strokeStyle = 'rgba(255,233,168,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, HOME.r * zoom * pulse, 0, 6.29); ctx.stroke();
  ctx.save(); ctx.translate(x, y); ctx.rotate(s.time * 0.15); ctx.scale(zoom, zoom);
  ctx.fillStyle = '#2c4a7d'; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.29); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#3d639b'; ctx.fillRect(24, -6, 30, 12);
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(56, 0, 5, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  ctx.textAlign = 'center'; ctx.font = 'bold 18px Georgia, serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Hearth Beacon', x, y + HOME.r * zoom + 30);
}

function drawShip(ctx, s, toX, toY, zoom) {
  const x = toX(s.ship.x), y = toY(s.ship.y);
  ctx.save(); ctx.translate(x, y); ctx.rotate(s.ship.angle); ctx.scale(zoom, zoom);
  // Lantern glow.
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 58);
  glow.addColorStop(0, 'rgba(255,220,140,0.5)'); glow.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 58, 0, 6.29); ctx.fill();
  // Engine flame.
  if (s.ship.thrust > 0) {
    const fl = 26 + s.ship.thrust * 30 + Math.sin(s.time * 40) * 6;
    const fg = ctx.createLinearGradient(-16, 0, -16 - fl, 0);
    fg.addColorStop(0, '#fff3c4'); fg.addColorStop(0.4, '#ffb347'); fg.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(-14, -7); ctx.lineTo(-16 - fl, 0); ctx.lineTo(-14, 7); ctx.closePath(); ctx.fill();
  }
  // Hull: a paper-lantern skiff silhouette.
  ctx.fillStyle = '#f4f7ff'; ctx.strokeStyle = '#2c4a7d'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.quadraticCurveTo(10, -15, -16, -11);
  ctx.lineTo(-22, -20); ctx.lineTo(-18, 0); ctx.lineTo(-22, 20); ctx.lineTo(-16, 11);
  ctx.quadraticCurveTo(10, 15, 30, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff8a5c';
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.quadraticCurveTo(16, -9, 4, -8);
  ctx.lineTo(4, 8); ctx.quadraticCurveTo(16, 9, 30, 0); ctx.fill();
  ctx.fillStyle = '#12325e';
  ctx.beginPath(); ctx.arc(9, 0, 6.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#9ff3ff'; ctx.beginPath(); ctx.arc(11, -2, 2.6, 0, 6.29); ctx.fill();
  ctx.restore();
  if (s.hurtCooldown > 0.55) {
    ctx.strokeStyle = 'rgba(255,110,110,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 34 * zoom, 0, 6.29); ctx.stroke();
  }
}
