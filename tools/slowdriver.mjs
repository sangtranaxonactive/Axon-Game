// Usage: node tools/slowdriver.mjs <mapId> [laps]
// How long do people who cannot really drive need? Simulates three of them on the real physics:
//   idle  — never touches a button (the kart drives itself along the yellow lines)
//   late  — steers the right way but reacts late and never drifts or boosts
//   wild  — mashes left/right at random
import fs from 'fs';
import { buildTrack } from '../src/track-core.js';
import * as sim from '../src/physics.js';
const id = process.argv[2] || 'easy-tour';
const map = JSON.parse(fs.readFileSync(new URL(`../public/maps/${id}.json`, import.meta.url)));
const laps = Number(process.argv[3]) || map.laps || 2;
let laneSum = 0, laneN = 0;
const track = buildTrack(map), pads = sim.padIndices(track, map), N = track.N;
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
function run(kind, slot) {
  const c = sim.createCar(track, slot, sim.gridPlace(track, slot).heading);
  let bits = 0, hold = 0; const hist = [];
  for (let t = 0; t < 60 * 600 && c.finishMs === null; t++) {
    if (kind === 'late') {
      const a = track.samples[(c.idx + Math.round(14 / track.step)) % N];
      const fx = sim.dsin(c.h), fz = sim.dcos(c.h), dx = a.x - c.x, dz = a.z - c.z;
      const cross = dz * fx - dx * fz; // > 0: target is to the right
      hist.push(cross > 2.5 ? sim.IN.RIGHT : cross < -2.5 ? sim.IN.LEFT : 0);
      bits = hist.length > 24 ? hist[hist.length - 25] : 0; // 0.4 s behind
    } else if (kind === 'wild') {
      if (--hold <= 0) { hold = 10 + Math.floor(rnd() * 50); const r = rnd(); bits = r < 0.35 ? sim.IN.LEFT : r < 0.7 ? sim.IN.RIGHT : 0; }
    } else if (kind === 'left') { bits = sim.IN.LEFT;
    } else if (kind === 'lane') { // a decent driver holding a line 5 m right of centre: the helper must not drag them to the middle
      const q = track.samples[c.idx], lat = (c.x - q.x) * q.nx + (c.z - q.z) * q.nz;
      const a2 = track.samples[(c.idx + Math.round(14 / track.step)) % N], tx = a2.x - a2.nx * 5, tz = a2.z - a2.nz * 5;
      const fx = sim.dsin(c.h), fz = sim.dcos(c.h), cross = (tz - c.z) * fx - (tx - c.x) * fz;
      bits = cross > 1 ? sim.IN.RIGHT : cross < -1 ? sim.IN.LEFT : 0;
      if (t > 300) { laneSum += -lat; laneN++; }
    }
    sim.stepCar(track, pads, c, bits, laps);
  }
  return c.finishMs;
}
console.log(`${map.name || id}: ${Math.round(track.length)} m × ${laps} lap(s)`);
let worst = 0;
for (const kind of ['idle', 'late', 'wild', 'left', 'lane']) {
  const ts = []; for (let s = 0; s < 8; s++) ts.push(run(kind, s));
  const bad = ts.some(t => t === null), max = bad ? Infinity : Math.max(...ts);
  worst = Math.max(worst, max);
  console.log(`  ${kind.padEnd(5)} slowest of 8: ${bad ? 'DID NOT FINISH' : (max / 1000).toFixed(1) + ' s'}   fastest: ${(Math.min(...ts.filter(t => t !== null)) / 1000).toFixed(1)} s`);
}
if (laneN) console.log(`  lane: average distance right of centre ${(laneSum / laneN).toFixed(1)} m (target 5.0)`);
console.log(worst <= 60000 ? '  OK: everyone home within a minute' : '  TOO SLOW for a one-minute finish');
