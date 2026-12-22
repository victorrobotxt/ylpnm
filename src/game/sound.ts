class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  diceRoll() {
    const freqs = [240, 320, 290, 410, 360];
    freqs.forEach((f, i) => {
      this.playTone(f + Math.random() * 40, 0.055, 'square', 0.035, i * 0.055);
    });
  }

  cashGain() {
    this.playTone(587.33, 0.12, 'triangle', 0.08, 0);
    this.playTone(880, 0.2, 'triangle', 0.09, 0.08);
  }

  cashPay() {
    this.playTone(392, 0.12, 'sine', 0.07, 0);
    this.playTone(293.66, 0.18, 'sine', 0.07, 0.09);
  }

  cardFlip() {
    this.playTone(460, 0.08, 'triangle', 0.06, 0);
    this.playTone(620, 0.11, 'triangle', 0.06, 0.06);
  }

  build() {
    this.playTone(220, 0.09, 'triangle', 0.09, 0);
    this.playTone(330, 0.11, 'triangle', 0.09, 0.07);
    this.playTone(440, 0.14, 'triangle', 0.08, 0.14);
  }

  jail() {
    this.playTone(185, 0.22, 'sawtooth', 0.06, 0);
    this.playTone(138.59, 0.34, 'sawtooth', 0.06, 0.14);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.09, idx * 0.11);
    });
  }
}

export const soundFx = new SoundEngine();
