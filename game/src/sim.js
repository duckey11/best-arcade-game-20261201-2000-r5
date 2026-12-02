// Deterministic headless simulation. Same engine, same seed, fixed input
// policy: replaying it twice must produce byte-identical output.
import { createGame, step, snapshot, DT, LANES, MOTH_X } from './engine.js';
import { fnv1a } from './rng.js';
// Simple autopilot: every 0.5s pick the free lane (no fiend in the danger
// window) with the most motes ahead of the moth. Deterministic.
function autopilotLane(g) {
    const blocked = new Set();
    for (const f of g.fiends) {
        if (f.x > 110 && f.x < 660)
            blocked.add(f.lane);
    }
    let bestLane = g.lane;
    let bestScore = -Infinity;
    for (let lane = 0; lane < 3; lane++) {
        if (blocked.has(lane))
            continue;
        let score = 0;
        for (const m of g.motesArr) {
            if (m.lane === lane && m.x > MOTH_X && m.x < 760)
                score++;
        }
        for (const f of g.fiends) {
            if (f.lane === lane && f.x > MOTH_X && f.x < 950)
                score -= 3;
        }
        if (lane === g.lane)
            score += 0.5; // prefer staying put on ties
        if (score > bestScore) {
            bestScore = score;
            bestLane = lane;
        }
    }
    return bestLane;
}
// Run the simulation and return the live GameState (for still-frame shots).
export function runSimState(seconds, mode = 'auto') {
    const g = createGame(0);
    const steps = Math.round(seconds / DT);
    const traceLines = [];
    let lane = 1;
    for (let i = 0; i < steps; i++) {
        if (mode === 'auto' && i % 30 === 0)
            lane = autopilotLane(g);
        step(g, DT, lane);
        if (i % 60 === 59) {
            traceLines.push(JSON.stringify(snapshot(g)));
        }
        if (g.over) {
            traceLines.push(JSON.stringify(snapshot(g)));
            break;
        }
    }
    return { g, traceLines };
}
export function runSim(seconds, mode = 'auto') {
    const { g, traceLines } = runSimState(seconds, mode);
    const trace = traceLines.join('\n');
    return {
        seconds,
        score: Math.floor(g.score),
        motes: g.motes,
        comboMax: g.comboMax,
        lives: g.lives,
        current: g.current,
        wardenDefeated: g.wardenDefeated,
        relicsCollected: g.relicsCollected,
        hits: g.hits,
        featsUnlocked: Object.keys(g.feats).length,
        featLabels: g.featLog.map((f) => f.label),
        over: g.over,
        time: Math.round(g.time * 1000) / 1000,
        trace,
        hash: fnv1a(trace),
    };
}
export { LANES };
