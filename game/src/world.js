// Sector generation: planets worth reaching, stations, anomalies, hazards.
import { WORLD_W, WORLD_H, PLANET_COUNT, PLANET_KINDS, NAME_A, NAME_B, SITE_NAMES, ANOMALY_NAMES } from './config.js';
import { makeRng } from './random.js';

export function generateSector(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const planets = [];
  let guard = 0;
  while (planets.length < PLANET_COUNT && guard++ < 4000) {
    const x = rng.range(320, WORLD_W - 320);
    const y = rng.range(300, WORLD_H - 300);
    if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 520) continue;
    if (planets.some((p) => Math.hypot(p.x - x, p.y - y) < 640)) continue;
    const kind = PLANET_KINDS[planets.length % PLANET_KINDS.length];
    const name = NAME_A[planets.length % NAME_A.length] + NAME_B[(planets.length * 5 + 3) % NAME_B.length];
    planets.push({
      id: planets.length, x, y, name, kind: kind.kind, hue: kind.hue,
      trait: kind.trait, yieldName: kind.yield,
      radius: rng.range(46, 88), ring: rng.chance(0.35), moons: rng.int(0, 2),
      bands: rng.int(3, 6), phase: rng.range(0, Math.PI * 2),
      discovered: false, surveyed: false,
      site: rng.chance(0.55) ? SITE_NAMES[planets.length % SITE_NAMES.length] : null,
      cache: rng.chance(0.4) ? rng.int(14, 30) : 0,
      hazard: rng.chance(0.3) ? rng.pick(['solar flare', 'spore cloud', 'gravitic shear']) : null,
      dataValue: rng.int(18, 46),
    });
  }
  const stations = [
    { x: WORLD_W / 2, y: WORLD_H / 2, name: 'Hearth Anchorage', home: true },
    { x: rng.range(700, 1300), y: rng.range(600, 1100), name: 'Far Lantern Post', home: false },
    { x: rng.range(WORLD_W - 1300, WORLD_W - 700), y: rng.range(WORLD_H - 1100, WORLD_H - 600), name: 'Quiet Meridian Dock', home: false },
  ];
  const anomalies = ANOMALY_NAMES.map((name, i) => ({
    id: i, name, x: rng.range(500, WORLD_W - 500), y: rng.range(450, WORLD_H - 450),
    radius: rng.range(26, 44), found: false, phase: rng.range(0, 6),
  }));
  const asteroids = Array.from({ length: 150 }, () => ({
    x: rng.range(80, WORLD_W - 80), y: rng.range(80, WORLD_H - 80),
    r: rng.range(7, 26), rot: rng.range(0, 6), spin: rng.range(-0.4, 0.4),
    vx: rng.range(-9, 9), vy: rng.range(-9, 9), seed: rng.range(0, 100),
  }));
  const nebulae = Array.from({ length: 9 }, (_, i) => ({
    x: rng.range(0, WORLD_W), y: rng.range(0, WORLD_H),
    r: rng.range(420, 900), hue: [265, 205, 325, 175, 25][i % 5], alpha: rng.range(0.05, 0.11),
  }));
  const stars = Array.from({ length: 900 }, () => ({
    x: rng.range(0, WORLD_W), y: rng.range(0, WORLD_H),
    r: rng.range(0.6, 2.2), tw: rng.range(0, 6),
  }));
  return { planets, stations, anomalies, asteroids, nebulae, stars };
}
