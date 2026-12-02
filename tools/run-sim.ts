// Node runner for the deterministic sim: prints one JSON line per run.
// Usage: node run-sim.js <seconds>
declare const process: { argv: string[] };
import { runSim } from '../game/src/sim.js';

const seconds = Number(process.argv[2] ?? 120) || 120;
const mode = (process.argv[3] === 'still' ? 'still' : 'auto') as 'auto' | 'still';
const result = runSim(seconds, mode);
console.log(JSON.stringify(result));
