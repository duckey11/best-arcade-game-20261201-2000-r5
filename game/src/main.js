// EMBERWING DRIFT — bootstrap, fixed-timestep loop, screens.
// The moth flies right on its own; the player only picks one of three
// wind lanes. Score flows from the first second, with no input at all.
import { createGame, step, DT } from './engine.js';
import { drawGame, drawGameOver, drawPause, drawTitle } from './render.js';
import { Sfx } from './audio.js';
import { bindInput } from './input.js';
import { runSim } from './sim.js';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const debugEl = document.getElementById('debug');
const simEl = document.getElementById('sim-output');
// Capture page errors so headless play-tests can see them in the DOM.
window.__ERRORS__ = [];
window.addEventListener('error', (ev) => {
    window.__ERRORS__.push(String(ev.message));
});
window.addEventListener('unhandledrejection', (ev) => {
    window.__ERRORS__.push('unhandled: ' + String(ev.reason));
});
function loadBest() {
    try {
        return Number(window.localStorage.getItem('emberwing-best') ?? 0) || 0;
    }
    catch {
        return 0;
    }
}
function saveBest(v) {
    try {
        window.localStorage.setItem('emberwing-best', String(Math.floor(v)));
    }
    catch {
        // Storage may be unavailable; best score is cosmetic.
    }
}
// ---- deterministic headless sim (?sim=SECONDS) ----
const params = new URLSearchParams(window.location.search);
const simSeconds = params.get('sim');
const shotParam = params.get('shot');
if (simSeconds !== null) {
    const seconds = Math.max(1, Math.min(900, Number(simSeconds) || 120));
    const result = runSim(seconds);
    const out = JSON.stringify(result, null, 2);
    if (simEl)
        simEl.textContent = out;
    document.title = 'sim-hash ' + result.hash;
    window.__SIM__ = result;
}
else if (shotParam !== null) {
    // Still-frame shot: run the autopilot sim, then render one real frame.
    // ?shot=SECONDS renders gameplay at that time; ?shot=over renders the
    // game-over screen from a real long run.
    const { drawGame: drawG, drawGameOver: drawO } = await import('./render.js');
    const { runSimState } = await import('./sim.js');
    if (shotParam === 'over') {
        const { g } = runSimState(240, 'auto');
        g.over = true;
        g.lives = 0;
        drawO(ctx, g);
        if (debugEl)
            debugEl.textContent = JSON.stringify({ shot: 'over', score: Math.floor(g.score), feats: Object.keys(g.feats).length });
    }
    else {
        const seconds = Math.max(1, Math.min(900, Number(shotParam) || 30));
        const { g } = runSimState(seconds, 'auto');
        drawG(ctx, g);
        if (debugEl) {
            debugEl.textContent = JSON.stringify({
                shot: seconds,
                score: Math.floor(g.score),
                combo: g.combo,
                lives: g.lives,
                current: g.current + 1,
                time: Math.round(g.time * 10) / 10,
                motes: g.motes,
                warden: g.warden ? g.warden.index + 1 : 0,
                wardenDefeated: g.wardenDefeated,
                errors: window.__ERRORS__,
            });
        }
    }
}
else {
    startGame(params.get('autostart') === '1');
}
function startGame(autostart = false) {
    const sfx = new Sfx();
    let g = createGame(loadBest());
    let screen = autostart ? 'play' : 'title';
    if (autostart)
        g.started = true;
    let lane = 1;
    let acc = 0;
    let last = performance.now();
    let lastEventCount = 0;
    let lastCurrent = 0;
    let lastWarden = false;
    function reset() {
        g = createGame(loadBest());
        lane = 1;
        lastEventCount = 0;
        lastCurrent = 0;
        lastWarden = false;
        screen = 'play';
    }
    function playEvents() {
        // Map new engine events to sounds.
        for (let i = lastEventCount; i < g.events.length; i++) {
            const ev = g.events[i];
            if (ev.kind === 'hit')
                sfx.hit();
            else if (ev.kind === 'shield-block')
                sfx.shieldBlock();
            else if (ev.kind === 'relic')
                sfx.relic();
            else if (ev.kind === 'warden')
                sfx.warden();
            else if (ev.kind === 'warden-down')
                sfx.wardenDown();
            else if (ev.kind === 'current')
                sfx.current();
            else if (ev.kind === 'gameover')
                sfx.gameOver();
        }
        lastEventCount = g.events.length;
        if (g.warden && !lastWarden)
            lastWarden = true;
        if (!g.warden)
            lastWarden = false;
        if (g.current !== lastCurrent)
            lastCurrent = g.current;
    }
    bindInput(canvas, (e) => {
        sfx.ensure();
        if (e.type === 'up')
            lane = Math.max(0, lane - 1);
        else if (e.type === 'down')
            lane = Math.min(2, lane + 1);
        else if (e.type === 'lane')
            lane = e.lane;
        else if (e.type === 'start') {
            if (screen === 'title' || screen === 'over')
                reset();
        }
        else if (e.type === 'restart') {
            if (screen === 'over' || screen === 'play' || screen === 'pause')
                reset();
        }
        else if (e.type === 'pause') {
            if (screen === 'play')
                screen = 'pause';
            else if (screen === 'pause')
                screen = 'play';
        }
    });
    // Expose state for headless play-testing.
    window.__EMBERWING__ = {
        state: () => ({
            screen,
            score: Math.floor(g.score),
            combo: g.combo,
            lives: g.lives,
            current: g.current,
            time: Math.round(g.time * 10) / 10,
            motes: g.motes,
            warden: g.warden ? { index: g.warden.index, hits: g.warden.hits } : null,
            wardenDefeated: g.wardenDefeated,
            over: g.over,
            errors: window.__ERRORS__,
        }),
        press: (key) => {
            // Synthetic key path for automated tests.
            const ev = new KeyboardEvent('keydown', { key });
            window.dispatchEvent(ev);
        },
    };
    function frame(now) {
        requestAnimationFrame(frame);
        let elapsed = (now - last) / 1000;
        last = now;
        if (elapsed > 0.25)
            elapsed = 0.25; // tab was away; don't spiral
        if (screen === 'play') {
            acc += elapsed;
            let guard = 0;
            while (acc >= DT && guard < 8) {
                step(g, DT, lane);
                acc -= DT;
                guard++;
                if (g.over) {
                    screen = 'over';
                    saveBest(g.score);
                    break;
                }
            }
            if (guard >= 8)
                acc = 0;
            playEvents();
            drawGame(ctx, g);
        }
        else if (screen === 'title') {
            g.time += elapsed * 0.2; // gentle background drift on the title screen
            drawTitle(ctx, g);
        }
        else if (screen === 'pause') {
            drawPause(ctx, g);
        }
        else {
            drawGameOver(ctx, g);
        }
        if (debugEl) {
            debugEl.textContent = JSON.stringify({
                screen,
                score: Math.floor(g.score),
                combo: g.combo,
                lives: g.lives,
                current: g.current + 1,
                time: Math.round(g.time * 10) / 10,
                motes: g.motes,
                wardenDefeated: g.wardenDefeated,
                warden: g.warden ? g.warden.index + 1 : 0,
                over: g.over,
                errors: window.__ERRORS__,
            });
        }
    }
    requestAnimationFrame(frame);
}
