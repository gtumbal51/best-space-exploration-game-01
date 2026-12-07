// Deterministic staged scenes for the screenshots (?shot=cover|scan|dock|chart).
import { logFind } from './discoveries.js';

export function stageShot(state, shot) {
  state.mode = 'play';
  const planets = state.world.planets;
  const home = state.world.stations[0];
  state.day = 3;
  state.data = 86; state.salvage = 34;
  if (shot === 'cover') {
    const p = planets[0];
    p.discovered = true; p.surveyed = true; state.charted = 4;
    planets[1].discovered = true; planets[2].discovered = true; planets[2].surveyed = true;
    state.ship.x = p.x + p.radius + 300; state.ship.y = p.y + 120;
    state.ship.angle = -2.75; state.ship.thrusting = 1;
    state.ship.waypoint = { x: planets[1].x, y: planets[1].y };
    state.fuel = 68; state.hull = 84;
    logFind(state, `Charted ${p.name}`, `${p.kind} world, ${p.trait}. +32 data. Fuel cache found.`);
    logFind(state, 'Anomaly: Echo Bloom', 'Impossible signal recorded. +26 data, +8 salvage.', 'anomaly');
    logFind(state, `Signal: ${planets[1].name}`, `${planets[1].kind} world marked on the chart.`);
    state.toast = { title: `Charted ${p.name}`, detail: '4/10 worlds charted — the route home just changed.', t: 9 };
  } else if (shot === 'scan') {
    const p = planets[3];
    state.ship.x = p.x + 340; state.ship.y = p.y + 150; state.ship.angle = -2.6;
    p.discovered = true; planets[4].discovered = true; state.charted = 5;
    const a = state.world.anomalies[0];
    a.x = p.x + 260; a.y = p.y - 190; a.found = true;
    state.pulse = { x: state.ship.x, y: state.ship.y, r: 430, max: 620 };
    state.fuel = 54; state.hull = 92;
    logFind(state, 'Anomaly: Echo Bloom', 'Scan pulse answered by something that sings back.', 'anomaly');
    logFind(state, `Signal: ${p.name}`, `${p.kind} world, ${p.trait}.`);
    state.toast = { title: 'Scan pulse away', detail: 'Two signals answered. One of them is impossible.', t: 9 };
  } else if (shot === 'dock') {
    state.ship.x = home.x + 120; state.ship.y = home.y - 60; state.ship.angle = 2.6;
    state.docked = home; state.charted = 6; state.data = 118;
    planets.forEach((p, i) => { if (i < 7) p.discovered = true; if (i < 6) p.surveyed = true; });
    logFind(state, 'Docked: Hearth Anchorage', 'Fuel and hull restored. Spend data on upgrades.');
    logFind(state, `Charted ${planets[5].name}`, `${planets[5].kind} world. +41 data.`);
    state.toast = null;
  } else if (shot === 'chart') {
    state.chartOpen = true; state.charted = 7;
    planets.forEach((p, i) => { if (i < 10) p.discovered = true; if (i < 7) p.surveyed = true; });
    state.ship.x = planets[7].x - 200; state.ship.y = planets[7].y;
    logFind(state, 'Sector chart updated', '7/10 worlds charted. Three names still missing.');
    state.toast = null;
  }
}
