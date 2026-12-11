export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private hoofTimer = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      this.ctx = new AudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public updateHoofbeats(dt: number, speed: number, active: boolean): void {
    if (!active || this.muted || !this.ctx || speed < 5) return;
    const interval = Math.max(0.14, 0.42 - speed * 0.0065);
    this.hoofTimer += dt;
    if (this.hoofTimer >= interval) {
      this.hoofTimer = 0;
      this.playTone(92 + Math.random() * 24, 0.045, 'triangle', 0.04);
    }
  }

  public playSpur(): void {
    this.playSweep(180, 340, 0.14, 'sawtooth', 0.06);
  }

  public playStandAbility(): void {
    this.playSweep(320, 880, 0.22, 'sine', 0.09);
  }

  public playTimeStop(): void {
    this.playSweep(420, 52, 0.55, 'sawtooth', 0.14);
  }

  public playEvolution(): void {
    this.playTone(440, 0.12, 'triangle', 0.09);
    window.setTimeout(() => this.playTone(554, 0.14, 'triangle', 0.09), 90);
    window.setTimeout(() => this.playTone(659, 0.25, 'triangle', 0.11), 180);
  }

  public playFinish(): void {
    this.playTone(523.25, 0.15, 'triangle', 0.1);
    window.setTimeout(() => this.playTone(659.25, 0.15, 'triangle', 0.1), 120);
    window.setTimeout(() => this.playTone(783.99, 0.3, 'triangle', 0.12), 240);
  }

  private playTone(freq: number, duration: number, type: OscillatorType, gainVal: number): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  private playSweep(startFreq: number, endFreq: number, duration: number, type: OscillatorType, gainVal: number): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }
}
