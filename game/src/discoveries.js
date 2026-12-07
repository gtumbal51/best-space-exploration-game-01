// The captain's log: every find is written down, and finds change the route.
export function logFind(state, title, detail, tone = 'data') {
  state.log.unshift({ title, detail, tone, day: state.day });
  state.log = state.log.slice(0, 9);
  state.toast = { title, detail, t: 4.2 };
}

export function surveyPlanet(state, planet) {
  planet.surveyed = true;
  planet.discovered = true;
  state.charted += 1;
  state.data += planet.dataValue;
  let extra = '';
  if (planet.cache) { state.fuel = Math.min(state.fuelMax, state.fuel + planet.cache); extra = ` Fuel cache +${planet.cache}.`; }
  if (planet.site) { state.salvage += 12; extra += ` Salvaged ${planet.site} (+12).`; }
  if (planet.hazard) { state.hull = Math.max(1, state.hull - 7); extra += ` ${planet.hazard} scorched the hull (-7).`; }
  logFind(state, `Charted ${planet.name}`, `${planet.kind} world, ${planet.trait}. +${planet.dataValue} ${planet.yieldName}.${extra}`);
}

export function revealAnomaly(state, anomaly) {
  anomaly.found = true;
  state.data += 26;
  state.salvage += 8;
  logFind(state, `Anomaly: ${anomaly.name}`, 'Impossible signal recorded. +26 data, +8 salvage.', 'anomaly');
}

export const UPGRADES = [
  { key: '1', name: 'Long Tanks', cost: 30, desc: '+40 max fuel, refilled', apply: (s) => { s.fuelMax += 40; s.fuel = s.fuelMax; } },
  { key: '2', name: 'Deep Scanner', cost: 40, desc: 'scan range +45%', apply: (s) => { s.scanMult *= 1.45; } },
  { key: '3', name: 'Hull Plating', cost: 35, desc: '+40 max hull, repaired', apply: (s) => { s.hullMax += 40; s.hull = s.hullMax; } },
  { key: '4', name: 'Ion Sails', cost: 45, desc: 'thrust +35%, burn -25%', apply: (s) => { s.thrustMult *= 1.35; s.burnMult *= 0.75; } },
];
