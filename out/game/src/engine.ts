// EMBERWING DRIFT — pure game logic. No DOM, no Math.random, no Date.now.
// Everything random comes from the seeded rng, so a fixed input script
// replayed twice produces byte-identical state.

import { mulberry32 } from './rng.js';

export const W = 1280;
export const H = 800;
export const LANES = [200, 400, 600];
export const MOTH_X = 220;
export const SEED = 1337;
export const DT = 1 / 60;

export interface CurrentDef {
  name: string;
  color: string;
  skyTop: string;
  skyBot: string;
}

export const CURRENTS: CurrentDef[] = [
  { name: 'Ember Breeze', color: '#ff9a3c', skyTop: '#160f2e', skyBot: '#2a1540' },
  { name: 'Lantern Drift', color: '#ffd166', skyTop: '#1a1230', skyBot: '#33203f' },
  { name: 'Mothlight Flow', color: '#ffe29a', skyTop: '#101c33', skyBot: '#27395c' },
  { name: 'Cinder Stream', color: '#ff6b4a', skyTop: '#1c0f2a', skyBot: '#3a1a33' },
  { name: 'Firefly Gale', color: '#b8ff6e', skyTop: '#0f2418', skyBot: '#1d4028' },
  { name: 'Golden Squall', color: '#ffc53d', skyTop: '#241608', skyBot: '#4a2c10' },
  { name: 'Ashen Tide', color: '#c9c2ff', skyTop: '#141126', skyBot: '#2c2648' },
  { name: 'Wisp Hurricane', color: '#7ef0ff', skyTop: '#081c26', skyBot: '#123a4a' },
  { name: 'Starfall Rush', color: '#ff8fd1', skyTop: '#200a24', skyBot: '#3d153f' },
  { name: 'Solar Flare', color: '#ffae00', skyTop: '#260f02', skyBot: '#4d2205' },
  { name: 'Moonlit Tempest', color: '#9db8ff', skyTop: '#070d1f', skyBot: '#16233f' },
  { name: 'Phoenix Crown', color: '#ff4d6d', skyTop: '#22060f', skyBot: '#48101f' },
];

export const WARDEN_MILESTONES = [25000, 75000, 150000];

export type RelicKind = 'magnet' | 'shield' | 'slow' | 'double' | 'life' | 'lock' | 'x2';

export const RELIC_KINDS: RelicKind[] = ['magnet', 'shield', 'slow', 'double', 'life', 'lock', 'x2'];

export const RELIC_INFO: Record<RelicKind, { label: string; color: string; blurb: string }> = {
  magnet: { label: 'Grand Magnet', color: '#ff5d8f', blurb: 'Mote magnet radius x2.3 for 12s' },
  shield: { label: 'Aegis Shield', color: '#7ef0ff', blurb: 'Blocks the next hit' },
  slow: { label: 'Stillwind', color: '#b8ff6e', blurb: 'Hazards drift at half speed for 5s' },
  double: { label: 'Twin Embers', color: '#ffd166', blurb: 'Motes worth double for 10s' },
  life: { label: 'Heart Ember', color: '#ff4d6d', blurb: '+1 life (max 5)' },
  lock: { label: 'Combo Lock', color: '#c9c2ff', blurb: 'Combo cannot reset for 10s' },
  x2: { label: 'Golden Hour', color: '#ffae00', blurb: 'All score x2 for 10s' },
};

export interface Mote {
  x: number;
  y: number;
  lane: number;
  phase: number;
  bonus: boolean;
}

export interface Fiend {
  x: number;
  y: number;
  lane: number;
  speed: number;
  phase: number;
}

export interface Relic {
  x: number;
  y: number;
  lane: number;
  kind: RelicKind;
  phase: number;
}

export interface Ring {
  x: number;
  lane: number;
  passed: boolean;
}

export interface Warden {
  milestone: number;
  index: number;
  hits: number;
  x: number;
  y: number;
  phase: number;
}

export interface Feat {
  id: string;
  label: string;
}

export const FEATS: Feat[] = [
  { id: 'mote-1', label: 'First Ember: collect 1 mote' },
  { id: 'mote-10', label: '10 motes collected' },
  { id: 'mote-50', label: '50 motes collected' },
  { id: 'mote-100', label: '100 motes collected' },
  { id: 'mote-250', label: '250 motes collected' },
  { id: 'mote-500', label: '500 motes collected' },
  { id: 'combo-3', label: 'Combo x3' },
  { id: 'combo-5', label: 'Combo x5' },
  { id: 'combo-8', label: 'Combo x8' },
  { id: 'combo-10', label: 'Combo x10' },
  { id: 'survive-60', label: 'Survived 60 seconds' },
  { id: 'survive-120', label: 'Survived 120 seconds' },
  { id: 'survive-180', label: 'Survived 180 seconds' },
  { id: 'warden-1', label: 'Storm Warden I defeated' },
  { id: 'warden-2', label: 'Storm Warden II defeated' },
  { id: 'warden-3', label: 'Storm Warden III defeated' },
  { id: 'current-6', label: 'Reached Current VI' },
  { id: 'current-12', label: 'Reached Current XII' },
  { id: 'relic-1', label: 'First relic claimed' },
  { id: 'relic-3', label: 'Three relics claimed' },
];

export interface Effects {
  magnet: number;
  slow: number;
  double: number;
  lock: number;
  x2: number;
}

export interface GameState {
  rng: () => number;
  time: number;
  score: number;
  combo: number;
  comboCount: number;
  comboMax: number;
  motes: number;
  motesSinceHit: number;
  lives: number;
  nextLifeAt: number;
  current: number;
  invuln: number;
  shield: boolean;
  effects: Effects;
  lane: number;
  mothY: number;
  motesArr: Mote[];
  fiends: Fiend[];
  relics: Relic[];
  rings: Ring[];
  warden: Warden | null;
  wardenDefeated: number;
  nextWarden: number;
  wardenCooldown: number;
  spawnMoteT: number;
  spawnFiendT: number;
  spawnRelicT: number;
  ringT: number;
  relicsCollected: number;
  hits: number;
  feats: Record<string, boolean>;
  featLog: { t: number; label: string }[];
  events: { t: number; kind: string; detail: string }[];
  over: boolean;
  flash: number;
  best: number;
  started: boolean;
}

export function createGame(best = 0): GameState {
  const g: GameState = {
    rng: mulberry32(SEED),
    time: 0,
    score: 0,
    combo: 1,
    comboCount: 0,
    comboMax: 1,
    motes: 0,
    motesSinceHit: 0,
    lives: 3,
    nextLifeAt: 25000,
    current: 0,
    invuln: 0,
    shield: false,
    effects: { magnet: 0, slow: 0, double: 0, lock: 0, x2: 0 },
    lane: 1,
    mothY: LANES[1],
    motesArr: [],
    fiends: [],
    relics: [],
    rings: [],
    warden: null,
    wardenDefeated: 0,
    nextWarden: 0,
    wardenCooldown: 0,
    spawnMoteT: 0.3,
    spawnFiendT: 3.5,
    spawnRelicT: 20,
    ringT: 0,
    relicsCollected: 0,
    hits: 0,
    feats: {},
    featLog: [],
    events: [],
    over: false,
    flash: 0,
    best,
    started: false,
  };
  return g;
}

function log(g: GameState, kind: string, detail: string): void {
  g.events.push({ t: Math.round(g.time * 1000) / 1000, kind, detail });
}

function unlock(g: GameState, id: string): void {
  if (!g.feats[id]) {
    g.feats[id] = true;
    const f = FEATS.find((x) => x.id === id);
    if (f) g.featLog.push({ t: Math.round(g.time * 1000) / 1000, label: f.label });
  }
}

function windSpeed(g: GameState): number {
  const base = 150 + g.current * 9;
  return g.effects.slow > 0 ? base * 0.5 : base;
}

function magnetRadius(g: GameState): number {
  return g.effects.magnet > 0 ? 320 : 140;
}

function scoreMult(g: GameState): number {
  return g.effects.x2 > 0 ? 2 : 1;
}

function blockedLanes(g: GameState): Set<number> {
  const s = new Set<number>();
  for (const f of g.fiends) {
    if (f.x > 110 && f.x < 660) s.add(f.lane);
  }
  return s;
}

function spawnMote(g: GameState, x: number, lane: number, bonus: boolean): void {
  g.motesArr.push({ x, y: LANES[lane], lane, phase: g.rng() * Math.PI * 2, bonus });
}

function checkFeats(g: GameState): void {
  const m = g.motes;
  if (m >= 1) unlock(g, 'mote-1');
  if (m >= 10) unlock(g, 'mote-10');
  if (m >= 50) unlock(g, 'mote-50');
  if (m >= 100) unlock(g, 'mote-100');
  if (m >= 250) unlock(g, 'mote-250');
  if (m >= 500) unlock(g, 'mote-500');
  if (g.comboMax >= 3) unlock(g, 'combo-3');
  if (g.comboMax >= 5) unlock(g, 'combo-5');
  if (g.comboMax >= 8) unlock(g, 'combo-8');
  if (g.comboMax >= 10) unlock(g, 'combo-10');
  if (g.time >= 60) unlock(g, 'survive-60');
  if (g.time >= 120) unlock(g, 'survive-120');
  if (g.time >= 180) unlock(g, 'survive-180');
  if (g.wardenDefeated >= 1) unlock(g, 'warden-1');
  if (g.wardenDefeated >= 2) unlock(g, 'warden-2');
  if (g.wardenDefeated >= 3) unlock(g, 'warden-3');
  if (g.current >= 5) unlock(g, 'current-6');
  if (g.current >= 11) unlock(g, 'current-12');
  if (g.relicsCollected >= 1) unlock(g, 'relic-1');
  if (g.relicsCollected >= 3) unlock(g, 'relic-3');
}

function applyRelic(g: GameState, kind: RelicKind): void {
  g.relicsCollected++;
  const info = RELIC_INFO[kind];
  log(g, 'relic', info.label);
  switch (kind) {
    case 'magnet':
      g.effects.magnet = 12;
      break;
    case 'shield':
      g.shield = true;
      break;
    case 'slow':
      g.effects.slow = 5;
      break;
    case 'double':
      g.effects.double = 10;
      break;
    case 'life':
      if (g.lives < 5) g.lives++;
      break;
    case 'lock':
      g.effects.lock = 10;
      break;
    case 'x2':
      g.effects.x2 = 10;
      break;
  }
}

function collectMote(g: GameState): void {
  const val = 50 * g.combo * (g.effects.double > 0 ? 2 : 1) * scoreMult(g);
  g.score += val;
  g.motes++;
  g.motesSinceHit++;
  g.comboCount++;
  if (g.comboCount >= 10 && g.combo < 10) {
    g.combo++;
    g.comboCount = 0;
    if (g.combo > g.comboMax) g.comboMax = g.combo;
    log(g, 'combo', 'x' + g.combo);
  }
}

function hitFiend(g: GameState, fiend: Fiend): void {
  fiend.x = -9999; // mark for removal
  if (g.shield) {
    g.shield = false;
    log(g, 'shield-block', 'Aegis Shield absorbed a hit');
    return;
  }
  g.lives--;
  g.hits++;
  g.invuln = 2;
  g.flash = 0.45;
  if (g.effects.lock <= 0) {
    g.combo = 1;
    g.comboCount = 0;
    g.motesSinceHit = 0;
  }
  log(g, 'hit', 'lives left ' + g.lives);
  if (g.lives <= 0) {
    g.over = true;
    log(g, 'gameover', 'final score ' + Math.floor(g.score));
  }
}

function defeatWarden(g: GameState): void {
  const w = g.warden;
  if (!w) return;
  g.wardenDefeated++;
  g.score += 5000 * scoreMult(g);
  log(g, 'warden-down', 'Warden ' + (w.index + 1) + ' defeated +5000');
  // Bonus mote rain: 30 motes scattered ahead.
  for (let i = 0; i < 30; i++) {
    const lane = Math.floor(g.rng() * 3);
    spawnMote(g, 480 + g.rng() * 780, lane, true);
  }
  g.warden = null;
  g.rings = [];
  g.nextWarden++;
  g.wardenCooldown = 4;
}

// One fixed step. `laneInput` is the lane the player wants (0..2); pass the
// current lane to hold. Returns nothing; state mutates in place.
export function step(g: GameState, dt: number, laneInput: number): void {
  if (g.over) return;
  g.started = true;
  g.time += dt;
  const prevCurrent = g.current;
  g.current = Math.min(11, Math.floor(g.time / 20));
  if (g.current !== prevCurrent) {
    log(g, 'current', CURRENTS[g.current].name);
  }

  // Baseline score flows from the very first second, even with no input.
  g.score += 25 * dt * scoreMult(g);

  // Life bonus every 25,000 points.
  while (g.score >= g.nextLifeAt) {
    if (g.lives < 5) {
      g.lives++;
      log(g, 'life', '+1 life at ' + g.nextLifeAt);
    }
    g.nextLifeAt += 25000;
  }

  // Lane movement: smooth glide toward the target lane.
  g.lane = laneInput;
  const targetY = LANES[g.lane];
  g.mothY += (targetY - g.mothY) * Math.min(1, dt * 11);

  const wind = windSpeed(g);
  const mag = magnetRadius(g);

  // ---- motes ----
  g.spawnMoteT -= dt;
  if (g.spawnMoteT <= 0) {
    const interval = Math.max(0.29, 0.42 - g.current * 0.012);
    g.spawnMoteT = interval;
    const lane = Math.floor(g.rng() * 3);
    spawnMote(g, 1300, lane, false);
    if (g.rng() < 0.14) {
      // A small cluster in the same lane.
      spawnMote(g, 1360, lane, false);
      spawnMote(g, 1420, lane, false);
    }
  }
  for (const m of g.motesArr) {
    const dx = MOTH_X - m.x;
    const dy = g.mothY - m.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < mag) {
      // Magnet pull toward the moth.
      const pull = 620 * dt;
      m.x += (dx / (d || 1)) * pull;
      m.y += (dy / (d || 1)) * pull;
    } else {
      m.x -= wind * dt;
    }
    m.phase += dt * 5;
  }
  // Collect motes that reach the moth.
  g.motesArr = g.motesArr.filter((m) => {
    const dx = MOTH_X - m.x;
    const dy = g.mothY - m.y;
    if (dx * dx + dy * dy < 46 * 46) {
      collectMote(g);
      return false;
    }
    return m.x > -80;
  });

  // ---- fiends (hazards) with the MERCY rule ----
  g.spawnFiendT -= dt;
  if (g.spawnFiendT <= 0 && g.fiends.length < 14) {
    g.spawnFiendT = Math.max(1.5, 3.0 - g.current * 0.12);
    const blocked = blockedLanes(g);
    let lane: number;
    if (blocked.size >= 2) {
      // Never wall off the last free lane: spawn into an already-blocked one,
      // preferring a lane the moth is not in so one stray fiend cannot
      // cascade into a wall of fiends in the moth's own lane.
      const nonMoth = [...blocked].filter((l) => l !== g.lane);
      const pool = nonMoth.length > 0 ? nonMoth : [...blocked];
      lane = pool[Math.floor(g.rng() * pool.length)];
    } else if (g.rng() < 0.85) {
      // Usually drift into a lane the moth is NOT in: a moth that holds
      // still is never cheap-shotted, and the danger comes from moving
      // carelessly into a fiend's lane. Mercy above still overrides this.
      const away = [0, 1, 2].filter((l) => l !== g.lane);
      lane = away[Math.floor(g.rng() * away.length)];
    } else {
      lane = Math.floor(g.rng() * 3);
    }
    const speed = 85 + g.current * 5 + g.rng() * 20;
    g.fiends.push({ x: 1320, y: LANES[lane], lane, speed, phase: g.rng() * Math.PI * 2 });
  }
  const slowFactor = g.effects.slow > 0 ? 0.5 : 1;
  for (const f of g.fiends) {
    f.x -= f.speed * slowFactor * dt;
    f.phase += dt * 3;
  }
  if (g.invuln > 0) g.invuln -= dt;
  if (g.flash > 0) g.flash -= dt;
  for (const f of g.fiends) {
    if (f.x < -999) continue;
    const dx = MOTH_X - f.x;
    const dy = g.mothY - f.y;
    if (dx * dx + dy * dy < 44 * 44 && g.invuln <= 0) {
      hitFiend(g, f);
      if (g.over) break;
    }
  }
  g.fiends = g.fiends.filter((f) => f.x > -80 && f.x > -9990);

  // ---- relics ----
  g.spawnRelicT -= dt;
  if (g.spawnRelicT <= 0) {
    g.spawnRelicT = 25 + g.rng() * 4;
    const kind = RELIC_KINDS[Math.floor(g.rng() * RELIC_KINDS.length)];
    const lane = Math.floor(g.rng() * 3);
    g.relics.push({ x: 1300, y: LANES[lane], lane, kind, phase: g.rng() * Math.PI * 2 });
  }
  for (const r of g.relics) {
    r.x -= wind * 0.9 * dt;
    r.phase += dt * 4;
    const dx = MOTH_X - r.x;
    const dy = g.mothY - r.y;
    if (dx * dx + dy * dy < 54 * 54) {
      applyRelic(g, r.kind);
      r.x = -9999;
    }
  }
  g.relics = g.relics.filter((r) => r.x > -80);

  // ---- Storm Warden (boss) ----
  if (g.wardenCooldown > 0) g.wardenCooldown -= dt;
  if (
    !g.warden &&
    g.nextWarden < WARDEN_MILESTONES.length &&
    g.score >= WARDEN_MILESTONES[g.nextWarden] &&
    g.wardenCooldown <= 0
  ) {
    const idx = g.nextWarden;
    g.warden = { milestone: WARDEN_MILESTONES[idx], index: idx, hits: 0, x: 880, y: 400, phase: 0 };
    g.ringT = 1.0;
    log(g, 'warden', 'Storm Warden ' + (idx + 1) + ' appears at ' + WARDEN_MILESTONES[idx]);
  }
  if (g.warden) {
    const w = g.warden;
    w.phase += dt;
    w.x = 880 + Math.sin(w.phase * 0.7) * 40;
    w.y = 400 + Math.sin(w.phase * 1.1) * 90;
    g.ringT -= dt;
    if (g.ringT <= 0) {
      g.ringT = 2.6;
      const lane = Math.floor(g.rng() * 3);
      g.rings.push({ x: 1300, lane, passed: false });
    }
    for (const r of g.rings) {
      r.x -= wind * dt;
      if (!r.passed && r.x <= MOTH_X) {
        r.passed = true;
        if (r.lane === g.lane && Math.abs(g.mothY - LANES[r.lane]) < 50) {
          w.hits++;
          log(g, 'ring', 'Weak ring passed ' + w.hits + '/3');
          if (w.hits >= 3) defeatWarden(g);
        }
      }
    }
    g.rings = g.rings.filter((r) => r.x > -120);
  }

  // ---- effect timers ----
  const e = g.effects;
  if (e.magnet > 0) e.magnet -= dt;
  if (e.slow > 0) e.slow -= dt;
  if (e.double > 0) e.double -= dt;
  if (e.lock > 0) e.lock -= dt;
  if (e.x2 > 0) e.x2 -= dt;

  checkFeats(g);
}

// Serialize the parts of state that matter for a determinism fingerprint.
export function snapshot(g: GameState): Record<string, unknown> {
  return {
    t: Math.round(g.time * 1000) / 1000,
    score: Math.floor(g.score),
    combo: g.combo,
    comboMax: g.comboMax,
    motes: g.motes,
    lives: g.lives,
    current: g.current,
    wardenDefeated: g.wardenDefeated,
    relics: g.relicsCollected,
    hits: g.hits,
    over: g.over,
    feats: Object.keys(g.feats).sort().length,
    motesOnScreen: g.motesArr.length,
    fiendsOnScreen: g.fiends.length,
  };
}
