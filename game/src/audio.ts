// Tiny WebAudio beeps. No audio files, no network. Everything is guarded
// so a headless browser without audio never throws.

export class Sfx {
  private ctx: AudioContext | null = null;
  private enabled = false;

  ensure(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.enabled = true;
    } catch {
      this.ctx = null;
      this.enabled = false;
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slide = 0): void {
    if (!this.enabled || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp);
      amp.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Audio is cosmetic; never break the game.
    }
  }

  mote(combo: number): void {
    this.tone(520 + combo * 45, 0.09, 'sine', 0.12, 220);
  }

  hit(): void {
    this.tone(160, 0.25, 'sawtooth', 0.16, -90);
  }

  shieldBlock(): void {
    this.tone(880, 0.12, 'triangle', 0.14, 220);
  }

  relic(): void {
    this.tone(660, 0.12, 'triangle', 0.14, 330);
    this.tone(990, 0.16, 'triangle', 0.1, 0);
  }

  warden(): void {
    this.tone(220, 0.5, 'sawtooth', 0.12, 440);
  }

  wardenDown(): void {
    this.tone(523, 0.14, 'triangle', 0.14, 0);
    this.tone(659, 0.14, 'triangle', 0.14, 0);
    this.tone(784, 0.3, 'triangle', 0.14, 0);
  }

  current(): void {
    this.tone(440, 0.2, 'sine', 0.08, 220);
  }

  gameOver(): void {
    this.tone(392, 0.3, 'sine', 0.12, -180);
    this.tone(262, 0.5, 'sine', 0.1, -120);
  }
}
