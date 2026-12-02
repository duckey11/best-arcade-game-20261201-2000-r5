// Canvas rendering for Emberwing Drift. Pure drawing from GameState.
import { CURRENTS, FEATS, H, LANES, MOTH_X, RELIC_INFO, W } from './engine.js';
import { mulberry32 } from './rng.js';
const stars = (() => {
    const rng = mulberry32(99);
    const out = [];
    for (let i = 0; i < 130; i++) {
        out.push({ x: rng() * W, y: rng() * H, r: 0.6 + rng() * 1.7, tw: rng() * Math.PI * 2 });
    }
    return out;
})();
function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}
function drawBackground(ctx, g) {
    const cur = CURRENTS[g.current];
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, cur.skyTop);
    grad.addColorStop(1, cur.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Stars.
    for (const s of stars) {
        const a = 0.35 + 0.35 * Math.sin(g.time * 1.4 + s.tw);
        ctx.globalAlpha = Math.max(0.08, a);
        ctx.fillStyle = '#fff8e0';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Wind streaks tinted with the current's color.
    ctx.strokeStyle = cur.color;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 2;
    const speed = 150 + g.current * 9;
    for (let i = 0; i < 26; i++) {
        const y = ((i * 67 + 31) % H) + Math.sin(g.time * 0.6 + i) * 8;
        const x = ((i * 389 - g.time * speed * (0.6 + (i % 5) * 0.12)) % (W + 240) + (W + 240)) % (W + 240) - 120;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 70 + (i % 4) * 22, y);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // The three wind lanes.
    for (let i = 0; i < 3; i++) {
        const y = LANES[i];
        ctx.strokeStyle = i === g.lane ? cur.color : 'rgba(255,255,255,0.13)';
        ctx.globalAlpha = i === g.lane ? 0.55 : 1;
        ctx.lineWidth = i === g.lane ? 3 : 2;
        ctx.setLineDash([14, 18]);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '600 13px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(i === 0 ? 'UPPER WIND' : i === 1 ? 'MIDDLE WIND' : 'LOWER WIND', 14, y - 12);
    }
}
function drawMote(ctx, x, y, phase, bonus) {
    const pulse = 1 + Math.sin(phase) * 0.18;
    const r = (bonus ? 9 : 7) * pulse;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
    glow.addColorStop(0, bonus ? 'rgba(255,214,102,0.95)' : 'rgba(255,154,60,0.9)');
    glow.addColorStop(0.35, 'rgba(255,120,40,0.45)');
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bonus ? '#ffe9a8' : '#ffd166';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
}
function drawFiend(ctx, x, y, phase) {
    const bob = Math.sin(phase) * 5;
    ctx.save();
    ctx.translate(x, y + bob);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 52);
    glow.addColorStop(0, 'rgba(160,40,80,0.55)');
    glow.addColorStop(1, 'rgba(160,40,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();
    // Spiky dark ember body.
    ctx.fillStyle = '#3d0a24';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + phase * 0.4;
        const r = i % 2 === 0 ? 30 : 20;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0)
            ctx.moveTo(px, py);
        else
            ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(-8, -6, 4.5, 0, Math.PI * 2);
    ctx.arc(8, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(-8, -6, 2, 0, Math.PI * 2);
    ctx.arc(8, -6, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}
function drawRelic(ctx, x, y, kind, phase) {
    const info = RELIC_INFO[kind];
    const bob = Math.sin(phase) * 6;
    ctx.save();
    ctx.translate(x, y + bob);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 46);
    glow.addColorStop(0, info.color + 'cc');
    glow.addColorStop(1, info.color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + Math.sin(phase * 1.5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = info.color;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = {
        magnet: 'M',
        shield: 'S',
        slow: 'Z',
        double: '2',
        life: '+',
        lock: 'L',
        x2: 'x2',
    };
    ctx.fillText(glyph[kind] ?? '?', 0, 1);
    ctx.restore();
}
function drawWarden(ctx, g) {
    const w = g.warden;
    if (!w)
        return;
    ctx.save();
    ctx.translate(w.x, w.y);
    const pulse = 1 + Math.sin(w.phase * 2) * 0.06;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 150 * pulse);
    glow.addColorStop(0, 'rgba(126,240,255,0.5)');
    glow.addColorStop(0.5, 'rgba(120,90,255,0.25)');
    glow.addColorStop(1, 'rgba(120,90,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 150 * pulse, 0, Math.PI * 2);
    ctx.fill();
    // Storm swirl.
    ctx.strokeStyle = '#7ef0ff';
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 62 + i * 18, w.phase * (0.8 + i * 0.2), w.phase * (0.8 + i * 0.2) + Math.PI * 1.35);
        ctx.stroke();
    }
    ctx.fillStyle = '#1a1033';
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(-14, -8, 6, 0, Math.PI * 2);
    ctx.arc(14, -8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STORM WARDEN ' + (w.index + 1), 0, 6);
    // Weak-ring progress pips.
    for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < w.hits ? '#ffd166' : 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.arc(-24 + i * 24, 30, 6, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    // Rings the moth must fly through.
    for (const r of g.rings) {
        ctx.save();
        ctx.translate(r.x, LANES[r.lane]);
        ctx.strokeStyle = r.passed ? 'rgba(255,209,102,0.25)' : '#ffd166';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,209,102,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}
function drawMoth(ctx, g) {
    if (g.invuln > 0 && Math.floor(g.time * 12) % 2 === 0)
        return; // blink
    const x = MOTH_X;
    const y = g.mothY;
    const flap = Math.sin(g.time * 16) * 0.55;
    ctx.save();
    ctx.translate(x, y);
    // Lantern glow carried by the moth.
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 95);
    glow.addColorStop(0, 'rgba(255,209,102,0.5)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 95, 0, Math.PI * 2);
    ctx.fill();
    // Wings.
    ctx.fillStyle = '#e8b4ff';
    ctx.save();
    ctx.rotate(-0.5 - flap * 0.5);
    ctx.beginPath();
    ctx.ellipse(-6, -16, 20, 11, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.rotate(0.5 + flap * 0.5);
    ctx.beginPath();
    ctx.ellipse(-6, 16, 20, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#c98cff';
    ctx.beginPath();
    ctx.ellipse(-8, -14, 12, 7, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-8, 14, 12, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = '#5b3a8c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head + eye.
    ctx.fillStyle = '#6d47a3';
    ctx.beginPath();
    ctx.arc(18, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(20, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1033';
    ctx.beginPath();
    ctx.arc(21, -2, 1.6, 0, Math.PI * 2);
    ctx.fill();
    // Antennae.
    ctx.strokeStyle = '#e8b4ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, -4);
    ctx.quadraticCurveTo(34, -12, 40, -10);
    ctx.moveTo(24, 4);
    ctx.quadraticCurveTo(34, 12, 40, 10);
    ctx.stroke();
    // Shield ring.
    if (g.shield) {
        ctx.strokeStyle = '#7ef0ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 40 + Math.sin(g.time * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}
function drawHud(ctx, g) {
    const cur = CURRENTS[g.current];
    ctx.textBaseline = 'alphabetic';
    // Score, big.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, 16, 14, 300, 74, 12);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText(String(Math.floor(g.score)).padStart(6, '0'), 30, 56);
    ctx.fillStyle = 'rgba(255,246,216,0.75)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('SCORE', 30, 76);
    // Combo.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, 332, 14, 150, 74, 12);
    ctx.fill();
    ctx.fillStyle = g.combo >= 5 ? '#ffd166' : '#fff6d8';
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText('x' + g.combo, 348, 52);
    ctx.fillStyle = 'rgba(255,246,216,0.75)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('COMBO ' + g.comboCount + '/10', 348, 76);
    // Lives as moth icons.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, 498, 14, 200, 74, 12);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
        const cx = 522 + i * 36;
        const cy = 50;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalAlpha = i < g.lives ? 1 : 0.18;
        ctx.fillStyle = '#e8b4ff';
        ctx.beginPath();
        ctx.ellipse(-3, -7, 9, 5, -0.5, 0, Math.PI * 2);
        ctx.ellipse(-3, 7, 9, 5, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5b3a8c';
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,246,216,0.75)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIVES', 522, 76);
    // Current + name + progress to next current.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, W - 316, 14, 300, 74, 12);
    ctx.fill();
    ctx.fillStyle = cur.color;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('CURRENT ' + (g.current + 1) + ' / 12', W - 30, 44);
    ctx.fillStyle = '#fff6d8';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(cur.name, W - 30, 68);
    const into = g.current >= 11 ? 1 : (g.time % 20) / 20;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, W - 286, 76, 240, 5, 2);
    ctx.fill();
    ctx.fillStyle = cur.color;
    roundRect(ctx, W - 286, 76, 240 * into, 5, 2);
    ctx.fill();
    // Best.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,246,216,0.6)';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('BEST  ' + Math.floor(Math.max(g.best, g.score)).toLocaleString('en-US'), W - 30, 110);
    // Active effect chips.
    const chips = [];
    if (g.effects.magnet > 0)
        chips.push('MAGNET ' + Math.ceil(g.effects.magnet) + 's');
    if (g.effects.slow > 0)
        chips.push('SLOW ' + Math.ceil(g.effects.slow) + 's');
    if (g.effects.double > 0)
        chips.push('MOTES x2 ' + Math.ceil(g.effects.double) + 's');
    if (g.effects.lock > 0)
        chips.push('COMBO LOCK ' + Math.ceil(g.effects.lock) + 's');
    if (g.effects.x2 > 0)
        chips.push('SCORE x2 ' + Math.ceil(g.effects.x2) + 's');
    if (g.shield)
        chips.push('SHIELD');
    ctx.textAlign = 'left';
    chips.forEach((c, i) => {
        const x = 16 + i * 0; // stacked vertically under score
        const y = 100 + i * 26;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        roundRect(ctx, x, y, 150, 21, 10);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.font = '700 12px system-ui, sans-serif';
        ctx.fillText(c, x + 10, y + 15);
    });
    // Hit flash.
    if (g.flash > 0) {
        ctx.fillStyle = 'rgba(255,40,70,' + (g.flash * 0.5).toFixed(3) + ')';
        ctx.fillRect(0, 0, W, H);
    }
}
function overlay(ctx, title, lines, foot, accent) {
    ctx.fillStyle = 'rgba(8,4,20,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText(title, W / 2, 210);
    ctx.fillStyle = '#fff6d8';
    ctx.font = '400 21px system-ui, sans-serif';
    lines.forEach((line, i) => {
        ctx.fillText(line, W / 2, 280 + i * 34);
    });
    ctx.fillStyle = 'rgba(255,246,216,0.85)';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(foot, W / 2, 280 + lines.length * 34 + 40);
}
export function drawTitle(ctx, g) {
    drawBackground(ctx, g);
    drawMoth(ctx, { ...g, invuln: 0, time: g.time });
    overlay(ctx, 'EMBERWING DRIFT', [
        'A lantern moth rides the wind. You only steer between three lanes.',
        'Score flows from the first second: +25 every second just for staying alive.',
        'Ember motes drift in every lane and are pulled to you by magnet.',
        'Each mote is worth 50 x your combo. Ten motes in a row raise the combo.',
        'Ember-fiends drift in from the right. One lane is always left open.',
        'Fly through a Storm Warden\'s weak rings 3 times to defeat it.',
        'Relics grant magnets, shields, slow-time, double motes, lives and x2 score.',
    ], 'W / S or ARROW KEYS to change lane  -  CLICK a lane  -  ENTER to start  -  P to pause', '#ffd166');
}
export function drawPause(ctx, g) {
    drawGame(ctx, g);
    overlay(ctx, 'PAUSED', ['The wind waits for you.'], 'Press P to keep drifting', '#7ef0ff');
}
export function drawGameOver(ctx, g) {
    drawBackground(ctx, g);
    const unlocked = FEATS.filter((f) => g.feats[f.id]);
    const lines = [
        'Final score  ' + Math.floor(g.score).toLocaleString('en-US'),
        'Best  ' + Math.floor(Math.max(g.best, g.score)).toLocaleString('en-US'),
        'Motes  ' + g.motes + '    Combo best  x' + g.comboMax + '    Wardens  ' + g.wardenDefeated + '/3',
        'Feats unlocked  ' + unlocked.length + ' / 20:  ' + unlocked.map((f) => f.label.split(':')[0]).join('  |  '),
    ];
    overlay(ctx, 'THE LANTERN FADES', lines, 'Press R to drift again', '#ff4d6d');
}
export function drawGame(ctx, g) {
    drawBackground(ctx, g);
    for (const m of g.motesArr)
        drawMote(ctx, m.x, m.y, m.phase, m.bonus);
    for (const r of g.relics)
        drawRelic(ctx, r.x, r.y, r.kind, r.phase);
    drawWarden(ctx, g);
    for (const f of g.fiends)
        drawFiend(ctx, f.x, f.y, f.phase);
    drawMoth(ctx, g);
    drawHud(ctx, g);
}
