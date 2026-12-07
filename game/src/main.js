// Lumen Drift — game loop, modes, scanning, surveying, docking, win/lose.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, START_FUEL, START_HULL, SCAN_RANGE, SURVEY_RANGE, PULSE_COOLDOWN, CHART_GOAL } from './config.js';
import { generateSector } from './world.js';
import { makeShip, updateShip } from './ship.js';
import { initInput, keys, pressed, mouse, consumePresses } from './input.js';
import { initAudio, sfx, toggleMute } from './audio.js';
import { logFind, surveyPlanet, revealAnomaly, UPGRADES } from './discoveries.js';
import { drawWorld, cameraFor } from './render.js';
import { stageShot } from './shots.js';
import { clamp, dist } from './random.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
initInput(canvas);

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

export function newState(seedValue) {
  const world = generateSector(seedValue);
  const home = world.stations[0];
  return {
    mode: 'title', paused: false, world,
    ship: makeShip(home.x + 150, home.y - 90),
    fuel: START_FUEL, fuelMax: START_FUEL, hull: START_HULL, hullMax: START_HULL,
    data: 0, salvage: 0, charted: 0, day: 1, elapsed: 0,
    log: [], toast: null, pulse: null, pulseCd: 0, particles: [],
    chartOpen: false, docked: null, nearest: null, shake: 0,
    scanMult: 1, thrustMult: 1, burnMult: 1, loseReason: '', seed: seedValue,
  };
}

let state = newState(seed);
if (shot) stageShot(state, shot);
window.__lumen = () => state;

function nearestInteractable() {
  let best = null;
  for (const p of state.world.planets) {
    const d = dist(state.ship, p) - p.radius;
    if (d < SURVEY_RANGE && !p.surveyed) best = { kind: 'planet', obj: p, d, label: `E — survey ${p.name} (${p.kind}, ${p.trait})` };
  }
  for (const s of state.world.stations) {
    const d = dist(state.ship, s);
    if (d < 150 && (!best || d < best.d)) best = { kind: 'station', obj: s, d, label: `E — dock at ${s.name} (refuel, repair, upgrade)` };
  }
  return best;
}

function scanPulse() {
  if (state.pulseCd > 0) return;
  state.pulseCd = PULSE_COOLDOWN;
  const range = SCAN_RANGE * state.scanMult;
  state.pulse = { x: state.ship.x, y: state.ship.y, r: 20, max: range };
  sfx.scan();
  let found = 0;
  for (const p of state.world.planets) {
    if (!p.discovered && dist(state.ship, p) < range) {
      p.discovered = true; found++;
      logFind(state, `Signal: ${p.name}`, `${p.kind} world, ${p.trait}. Marked on the chart.`);
    }
  }
  for (const a of state.world.anomalies) {
    if (!a.found && dist(state.ship, a) < range * 0.8) { revealAnomaly(state, a); found++; sfx.discover(); }
  }
  if (!found) logFind(state, 'Scan complete', 'Nothing new in range. The dark keeps its secrets a little longer.');
}

function interact() {
  if (state.docked) { state.docked = null; sfx.dock(); return; }
  const near = nearestInteractable();
  if (!near) return;
  if (near.kind === 'planet') {
    surveyPlanet(state, near.obj);
    sfx.discover();
    if (state.charted >= CHART_GOAL) { state.mode = 'won'; sfx.win(); }
  } else {
    state.docked = near.obj;
    state.fuel = state.fuelMax;
    state.hull = state.hullMax;
    state.ship.vx = 0; state.ship.vy = 0;
    logFind(state, `Docked: ${near.obj.name}`, 'Fuel and hull restored. Spend data on upgrades.');
    sfx.dock();
  }
}

function update(dt) {
  state.shake = Math.max(0, state.shake - dt);
  if (state.toast) state.toast.t -= dt;
  if (pressed.has('m')) state.chartOpen = !state.chartOpen;
  if (pressed.has('p')) state.paused = !state.paused;
  if (pressed.has('n')) toggleMute();
  if (state.mode === 'title') {
    if (pressed.has('enter') || mouse.clicked) { initAudio(); state.mode = 'play'; }
    return;
  }
  if (state.mode === 'won' || state.mode === 'lost') {
    if (pressed.has('r')) { const s = state.seed + 1; state = newState(s); state.mode = 'play'; }
    return;
  }
  if (state.paused || state.chartOpen) return;
  state.elapsed += dt;
  state.day = 1 + Math.floor(state.elapsed / 75);
  state.pulseCd = Math.max(0, state.pulseCd - dt);
  if (state.pulse) {
    state.pulse.r += dt * 520;
    if (state.pulse.r > state.pulse.max) state.pulse = null;
  }
  for (const a of state.world.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    if (a.x < 40 || a.x > WORLD_W - 40) a.vx *= -1;
    if (a.y < 40 || a.y > WORLD_H - 40) a.vy *= -1;
  }
  if (state.docked) {
    for (const u of UPGRADES) {
      if (pressed.has(u.key) && state.data >= u.cost) {
        state.data -= u.cost; u.apply(state);
        logFind(state, `Upgrade: ${u.name}`, u.desc);
        sfx.buy();
      }
    }
    if (pressed.has('e')) interact();
    return;
  }
  if (mouse.clicked) {
    initAudio();
    const cam = cameraFor(state);
    state.ship.waypoint = { x: clamp(mouse.x + cam.x, 40, WORLD_W - 40), y: clamp(mouse.y + cam.y, 40, WORLD_H - 40) };
  }
  if (pressed.has('q') || pressed.has(' ')) scanPulse();
  if (pressed.has('e')) interact();
  updateShip(state, dt);
  const near = nearestInteractable();
  state.nearest = near ? near.label
    : state.fuel < 22 ? '⚠ Fuel low — dock at a station or find a cache'
    : null;
  if (state.hull <= 0) {
    state.mode = 'lost';
    state.loseReason = 'The hull gave out among the asteroids.';
  } else if (state.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 12) {
    const nearStation = state.world.stations.some((s) => dist(state.ship, s) < 260);
    if (!nearStation) {
      state.mode = 'lost';
      state.loseReason = 'Out of fuel, far from any dock. Route planning is survival.';
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  drawWorld(ctx, state, now / 1000);
  consumePresses();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
