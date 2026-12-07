// All drawing: sector, planets as places, ship silhouette, HUD, log, chart.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, CHART_GOAL } from './config.js';
import { clamp } from './random.js';
import { UPGRADES } from './discoveries.js';

const INK = '#e8f4ff';
const DIM = '#9db8d6';
const GOLD = '#ffd166';
const TEAL = '#5eead4';

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(6,14,30,${alpha})`;
  ctx.strokeStyle = 'rgba(94,234,212,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}
function text(ctx, s, x, y, size = 15, color = INK, bold = false, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
  ctx.textAlign = 'left';
}
function bar(ctx, x, y, w, frac, color, label, value) {
  text(ctx, label, x, y - 4, 12, DIM, true);
  text(ctx, value, x + w, y - 4, 12, INK, true, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 10, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * clamp(frac, 0, 1)), 10, 5); ctx.fill();
}

export function cameraFor(state) {
  return {
    x: clamp(state.ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W),
    y: clamp(state.ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H),
  };
}

export function drawWorld(ctx, state, t) {
  const cam = cameraFor(state);
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 10 * state.shake : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * 10 * state.shake : 0;
  ctx.fillStyle = '#040814';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-cam.x + shakeX, -cam.y + shakeY);
  drawNebulae(ctx, state);
  drawStars(ctx, state, t);
  drawRoute(ctx, state, t);
  for (const a of state.world.anomalies) drawAnomaly(ctx, a, t);
  for (const p of state.world.planets) drawPlanet(ctx, p, t, state);
  for (const s of state.world.stations) drawStation(ctx, s, t);
  drawAsteroids(ctx, state, t);
  drawParticles(ctx, state);
  drawPulse(ctx, state);
  drawShip(ctx, state, t);
  ctx.restore();
  drawHud(ctx, state);
  drawLog(ctx, state);
  drawMinimap(ctx, state);
  if (state.chartOpen) drawChart(ctx, state);
  if (state.docked) drawDock(ctx, state);
  if (state.toast && state.toast.t > 0) drawToast(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'won' || state.mode === 'lost') drawEnd(ctx, state);
  if (state.paused) text(ctx, 'PAUSED — P to resume', VIEW_W / 2, VIEW_H / 2, 34, GOLD, true, 'center');
}

function drawNebulae(ctx, state) {
  for (const n of state.world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `hsla(${n.hue},85%,62%,${n.alpha})`);
    g.addColorStop(1, 'hsla(240,80%,20%,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 7); ctx.fill();
  }
}
function drawStars(ctx, state, t) {
  for (const s of state.world.stars) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.6 + s.tw);
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawRoute(ctx, state, t) {
  const target = state.ship.waypoint;
  if (!target) return;
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.setLineDash([10, 9]); ctx.lineDashOffset = -t * 40; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(state.ship.x, state.ship.y); ctx.lineTo(target.x, target.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = GOLD;
  ctx.beginPath(); ctx.arc(target.x, target.y, 16 + Math.sin(t * 4) * 3, 0, 7); ctx.stroke();
}
function drawPlanet(ctx, p, t, state) {
  const near = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) < 760;
  if (!p.discovered && !near && !state.chartOpen) {
    ctx.fillStyle = 'rgba(157,184,214,0.5)';
    ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fill();
    text(ctx, '?', p.x, p.y - 14, 16, DIM, true, 'center');
    return;
  }
  const glow = ctx.createRadialGradient(p.x, p.y, p.radius * 0.4, p.x, p.y, p.radius * 2.1);
  glow.addColorStop(0, `hsla(${p.hue},90%,65%,0.35)`);
  glow.addColorStop(1, 'hsla(240,80%,20%,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 2.1, 0, 7); ctx.fill();
  if (p.ring) {
    ctx.strokeStyle = `hsla(${p.hue},70%,78%,0.65)`; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.radius * 1.65, p.radius * 0.42, -0.35, 0, 7); ctx.stroke();
  }
  const body = ctx.createRadialGradient(p.x - p.radius * 0.4, p.y - p.radius * 0.4, p.radius * 0.1, p.x, p.y, p.radius);
  body.addColorStop(0, `hsl(${p.hue},85%,78%)`);
  body.addColorStop(0.55, `hsl(${p.hue},72%,52%)`);
  body.addColorStop(1, `hsl(${p.hue},75%,24%)`);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, 7); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, 7); ctx.clip();
  for (let i = 0; i < p.bands; i++) {
    ctx.fillStyle = `hsla(${(p.hue + 40) % 360},80%,${30 + i * 9}%,0.35)`;
    const yy = p.y - p.radius + (i + 0.5) * (p.radius * 2 / p.bands) + Math.sin(t * 0.4 + p.phase + i) * 3;
    ctx.beginPath(); ctx.ellipse(p.x, yy, p.radius * 1.05, p.radius * 0.16, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(2,6,20,0.42)';
  ctx.beginPath(); ctx.ellipse(p.x + p.radius * 0.55, p.y, p.radius * 0.75, p.radius * 1.02, 0, 0, 7); ctx.fill();
  ctx.restore();
  for (let i = 0; i < p.moons; i++) {
    const a = t * (0.25 + i * 0.13) + p.phase + i * 2.4;
    const mx = p.x + Math.cos(a) * p.radius * 1.8;
    const my = p.y + Math.sin(a) * p.radius * 0.85;
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.arc(mx, my, 7 - i * 2, 0, 7); ctx.fill();
  }
  text(ctx, p.surveyed ? `✓ ${p.name}` : p.name, p.x, p.y + p.radius + 24, 17, p.surveyed ? TEAL : INK, true, 'center');
  text(ctx, `${p.kind} · ${p.trait}`, p.x, p.y + p.radius + 44, 13, DIM, false, 'center');
  if (p.site && p.surveyed) text(ctx, p.site, p.x, p.y - p.radius - 14, 13, GOLD, true, 'center');
}
function drawStation(ctx, s, t) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(t * 0.12);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 42, 0, 7); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(38, -6, 30, 12);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(62, -16, 18, 32);
  }
  ctx.restore();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath(); ctx.arc(s.x, s.y, 15, 0, 7); ctx.fill();
  text(ctx, `⚓ ${s.name}`, s.x, s.y + 72, 16, GOLD, true, 'center');
  text(ctx, 'dock: E', s.x, s.y + 92, 12, DIM, false, 'center');
}
function drawAnomaly(ctx, a, t) {
  if (!a.found) return;
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `hsla(300,95%,72%,${0.75 - i * 0.2})`; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(a.x, a.y, a.radius + i * 13 + Math.sin(t * 2 + a.phase) * 4, (a.radius + i * 13) * 0.45, t * 0.4 + i, 0, 7);
    ctx.stroke();
  }
  text(ctx, `✦ ${a.name}`, a.x, a.y + a.radius + 34, 15, '#f0abfc', true, 'center');
}
function drawAsteroids(ctx, state, t) {
  for (const a of state.world.asteroids) {
    ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.rot + t * a.spin);
    ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = a.r * (0.72 + 0.34 * Math.abs(Math.sin(a.seed + i * 2.1)));
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawPulse(ctx, state) {
  if (!state.pulse) return;
  const p = state.pulse;
  ctx.strokeStyle = `rgba(94,234,212,${clamp(1 - p.r / p.max, 0, 1)})`;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke();
}
function drawShip(ctx, state, t) {
  const ship = state.ship;
  ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.angle);
  if (ship.thrusting > 0) {
    const flame = 26 + ship.thrusting * 22 + Math.sin(t * 34) * 6;
    const g = ctx.createLinearGradient(-16, 0, -16 - flame, 0);
    g.addColorStop(0, '#fef08a'); g.addColorStop(0.5, '#fb923c'); g.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-15, -7); ctx.lineTo(-16 - flame, 0); ctx.lineTo(-15, 7); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(6, -9); ctx.lineTo(-14, -20); ctx.lineTo(-19, -7);
  ctx.lineTo(-19, 7); ctx.lineTo(-14, 20); ctx.lineTo(6, 9); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f97316';
  ctx.beginPath(); ctx.moveTo(6, -9); ctx.lineTo(-14, -20); ctx.lineTo(-12, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6, 9); ctx.lineTo(-14, 20); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#082f49';
  ctx.beginPath(); ctx.ellipse(10, 0, 9, 5.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = TEAL;
  ctx.beginPath(); ctx.arc(12, 0, 3, 0, 7); ctx.fill();
  ctx.restore();
  text(ctx, 'SSV Lumen', ship.x, ship.y - 34, 13, INK, true, 'center');
}

function drawHud(ctx, state) {
  panel(ctx, 16, 16, 330, 172);
  text(ctx, '✦ LUMEN DRIFT', 34, 48, 24, GOLD, true);
  text(ctx, `Chart ${state.charted}/${CHART_GOAL} worlds · Day ${state.day}`, 34, 72, 15, INK, true);
  bar(ctx, 34, 92, 294, state.fuel / state.fuelMax, state.fuel < 22 ? '#f87171' : '#38bdf8', 'FUEL', `${Math.ceil(state.fuel)}/${state.fuelMax}`);
  bar(ctx, 34, 126, 294, state.hull / state.hullMax, state.hull < 30 ? '#f87171' : TEAL, 'HULL', `${Math.ceil(state.hull)}/${state.hullMax}`);
  text(ctx, `◈ Data ${state.data}    ⚙ Salvage ${state.salvage}`, 34, 168, 16, INK, true);
  panel(ctx, 16, VIEW_H - 64, 760, 48, 0.62);
  text(ctx, 'W thrust · A/D turn · Shift boost · E survey/dock · Q scan pulse · Click waypoint · M chart · P pause', 32, VIEW_H - 34, 15, DIM);
  const near = state.nearest;
  if (near) {
    panel(ctx, VIEW_W / 2 - 250, VIEW_H - 118, 500, 44, 0.8);
    text(ctx, near, VIEW_W / 2, VIEW_H - 90, 17, GOLD, true, 'center');
  }
}
function drawLog(ctx, state) {
  panel(ctx, VIEW_W - 356, 16, 340, 252);
  text(ctx, '📖 CAPTAIN\'S LOG', VIEW_W - 338, 44, 17, GOLD, true);
  let y = 72;
  for (const entry of state.log.slice(0, 4)) {
    text(ctx, entry.title, VIEW_W - 338, y, 15, entry.tone === 'anomaly' ? '#f0abfc' : TEAL, true);
    wrapText(ctx, entry.detail, VIEW_W - 338, y + 19, 304, 13, DIM);
    y += 52;
  }
  if (!state.log.length) text(ctx, 'No discoveries yet. Scan the dark.', VIEW_W - 338, y, 14, DIM);
}
function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `${size}px system-ui, sans-serif`;
  const words = s.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      text(ctx, line.trim(), x, yy, size, color); line = ''; yy += size + 3;
      if (yy > y + size * 2) return;
    }
    line += w + ' ';
  }
  if (line) text(ctx, line.trim(), x, yy, size, color);
}
function drawMinimap(ctx, state) {
  const x = VIEW_W - 356, y = 284, w = 340, h = 210;
  panel(ctx, x, y, w, h, 0.72);
  text(ctx, 'SECTOR CHART', x + 16, y + 26, 14, GOLD, true);
  const sx = (wx) => x + 14 + (wx / WORLD_W) * (w - 28);
  const sy = (wy) => y + 38 + (wy / WORLD_H) * (h - 52);
  for (const p of state.world.planets) {
    ctx.fillStyle = p.surveyed ? TEAL : p.discovered ? `hsl(${p.hue},85%,65%)` : 'rgba(157,184,214,0.55)';
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.surveyed ? 5 : 4, 0, 7); ctx.fill();
  }
  for (const s of state.world.stations) { ctx.fillStyle = GOLD; ctx.fillRect(sx(s.x) - 4, sy(s.y) - 4, 8, 8); }
  for (const a of state.world.anomalies) if (a.found) { ctx.fillStyle = '#f0abfc'; ctx.beginPath(); ctx.arc(sx(a.x), sy(a.y), 4, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(sx(state.ship.x), sy(state.ship.y), 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.stroke();
}
function drawChart(ctx, state) {
  ctx.fillStyle = 'rgba(2,6,18,0.88)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 90, 60, VIEW_W - 180, VIEW_H - 120, 0.95);
  text(ctx, '✦ THE HOLLOW STARS — SECTOR CHART', VIEW_W / 2, 112, 30, GOLD, true, 'center');
  text(ctx, `${state.charted}/${CHART_GOAL} worlds charted · fuel ${Math.ceil(state.fuel)} · data ${state.data} · M to close`, VIEW_W / 2, 142, 16, DIM, false, 'center');
  const x0 = 150, y0 = 170, w = VIEW_W - 300, h = VIEW_H - 300;
  const sx = (wx) => x0 + (wx / WORLD_W) * w;
  const sy = (wy) => y0 + (wy / WORLD_H) * h;
  ctx.strokeStyle = 'rgba(94,234,212,0.25)'; ctx.strokeRect(x0, y0, w, h);
  for (const p of state.world.planets) {
    ctx.fillStyle = p.surveyed ? TEAL : p.discovered ? `hsl(${p.hue},85%,62%)` : 'rgba(157,184,214,0.5)';
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.surveyed ? 11 : 8, 0, 7); ctx.fill();
    text(ctx, p.discovered ? p.name : '?', sx(p.x), sy(p.y) - 16, 13, p.surveyed ? TEAL : DIM, true, 'center');
  }
  for (const s of state.world.stations) {
    ctx.fillStyle = GOLD; ctx.fillRect(sx(s.x) - 7, sy(s.y) - 7, 14, 14);
    text(ctx, s.name, sx(s.x), sy(s.y) + 28, 13, GOLD, true, 'center');
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(sx(state.ship.x), sy(state.ship.y), 7, 0, 7); ctx.fill();
  text(ctx, 'SSV Lumen', sx(state.ship.x), sy(state.ship.y) - 14, 13, INK, true, 'center');
}
function drawDock(ctx, state) {
  panel(ctx, VIEW_W / 2 - 330, 150, 660, 430, 0.94);
  text(ctx, `⚓ ${state.docked.name}`, VIEW_W / 2, 200, 30, GOLD, true, 'center');
  text(ctx, `Fuel and hull restored · Data ${state.data} · Salvage ${state.salvage}`, VIEW_W / 2, 232, 16, DIM, false, 'center');
  let y = 282;
  for (const u of UPGRADES) {
    const afford = state.data >= u.cost;
    text(ctx, `[${u.key}] ${u.name}`, VIEW_W / 2 - 280, y, 20, afford ? TEAL : DIM, true);
    text(ctx, `${u.desc} — ${u.cost} data`, VIEW_W / 2 - 280, y + 26, 15, DIM);
    y += 62;
  }
  text(ctx, 'Press 1–4 to upgrade · E to undock', VIEW_W / 2, y + 16, 16, INK, true, 'center');
}
function drawToast(ctx, state) {
  const a = clamp(state.toast.t / 1.2, 0, 1);
  ctx.globalAlpha = a;
  panel(ctx, VIEW_W / 2 - 320, 196, 640, 76, 0.9);
  text(ctx, `✦ ${state.toast.title}`, VIEW_W / 2, 228, 21, GOLD, true, 'center');
  text(ctx, state.toast.detail.slice(0, 88), VIEW_W / 2, 254, 14, INK, false, 'center');
  ctx.globalAlpha = 1;
}
function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(2,6,18,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'LUMEN DRIFT', VIEW_W / 2, 250, 84, GOLD, true, 'center');
  text(ctx, 'Chart the Hollow Stars', VIEW_W / 2, 302, 30, TEAL, true, 'center');
  text(ctx, `Survey ${CHART_GOAL} worlds before fuel and hull run out. Every discovery changes the route home.`, VIEW_W / 2, 356, 19, INK, false, 'center');
  text(ctx, 'W thrust · A/D turn · Shift boost · E survey/dock · Q scan · Click waypoint · M chart', VIEW_W / 2, 404, 17, DIM, false, 'center');
  text(ctx, 'Press ENTER or click to launch', VIEW_W / 2, 478, 24, INK, true, 'center');
}
function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(2,6,18,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const won = state.mode === 'won';
  text(ctx, won ? '✦ CHART COMPLETE' : 'DRIFTING IN THE DARK', VIEW_W / 2, 280, 58, won ? GOLD : '#f87171', true, 'center');
  text(ctx, won ? 'The Hollow Stars have names now, because you went and looked.' : state.loseReason, VIEW_W / 2, 332, 20, INK, false, 'center');
  text(ctx, `Worlds charted ${state.charted} · Data ${state.data} · Salvage ${state.salvage} · Days ${state.day}`, VIEW_W / 2, 386, 19, TEAL, true, 'center');
  text(ctx, 'Press R to chart a new sector', VIEW_W / 2, 452, 21, INK, true, 'center');
}
