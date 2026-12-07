// Ship physics: thrust, drift, boost, waypoint steering, collisions.
import { THRUST, BOOST_MULT, TURN_RATE, DRAG, WORLD_W, WORLD_H } from './config.js';
import { down } from './input.js';
import { clamp } from './random.js';
import { setEngine, sfx } from './audio.js';

export function makeShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: 0, waypoint: null, hurtCd: 0 };
}

export function updateShip(state, dt) {
  const ship = state.ship;
  if (down('a', 'arrowleft')) ship.angle -= TURN_RATE * dt;
  if (down('d', 'arrowright')) ship.angle += TURN_RATE * dt;
  let thrust = 0;
  const boost = down('shift') && state.fuel > 0;
  if ((down('w', 'arrowup')) && state.fuel > 0) thrust = boost ? BOOST_MULT : 1;
  if (ship.waypoint && state.fuel > 0 && thrust === 0) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const want = Math.atan2(dy, dx);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += clamp(diff, -TURN_RATE * dt, TURN_RATE * dt);
    if (Math.abs(diff) < 0.5 && Math.hypot(dx, dy) > 90) thrust = 0.85;
    if (Math.hypot(dx, dy) <= 90) ship.waypoint = null;
  }
  if (thrust > 0) {
    const power = THRUST * state.thrustMult * thrust;
    ship.vx += Math.cos(ship.angle) * power * dt;
    ship.vy += Math.sin(ship.angle) * power * dt;
    state.fuel = Math.max(0, state.fuel - dt * (boost ? 3.4 : 1.55) * state.burnMult);
    spawnExhaust(state, thrust);
  }
  if (down('s', 'arrowdown')) { ship.vx *= Math.pow(0.25, dt); ship.vy *= Math.pow(0.25, dt); }
  const dragK = Math.pow(1 - DRAG * 0.12, dt * 60);
  ship.vx *= dragK; ship.vy *= dragK;
  ship.x = clamp(ship.x + ship.vx * dt, 40, WORLD_W - 40);
  ship.y = clamp(ship.y + ship.vy * dt, 40, WORLD_H - 40);
  ship.thrusting = thrust;
  ship.hurtCd = Math.max(0, ship.hurtCd - dt);
  setEngine(thrust);
  updateParticles(state, dt);
  collideAsteroids(state);
}

function spawnExhaust(state, thrust) {
  const ship = state.ship;
  for (let i = 0; i < 3; i++) {
    state.particles.push({
      x: ship.x - Math.cos(ship.angle) * 20, y: ship.y - Math.sin(ship.angle) * 20,
      vx: -Math.cos(ship.angle) * (90 + Math.random() * 70) + ship.vx * 0.4,
      vy: -Math.sin(ship.angle) * (90 + Math.random() * 70) + ship.vy * 0.4,
      life: 0.55, max: 0.55, r: 3 + thrust * 2.4,
    });
  }
}
function updateParticles(state, dt) {
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
}
function collideAsteroids(state) {
  const ship = state.ship;
  if (ship.hurtCd > 0) return;
  for (const a of state.world.asteroids) {
    if (Math.hypot(a.x - ship.x, a.y - ship.y) < a.r + 14) {
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 55) {
        state.hull = Math.max(0, state.hull - Math.min(16, speed / 14));
        ship.hurtCd = 1.1;
        ship.vx *= -0.35; ship.vy *= -0.35;
        sfx.hurt();
        state.shake = 0.45;
      }
      return;
    }
  }
}
export const shipSpeed = (ship) => Math.hypot(ship.vx, ship.vy);
