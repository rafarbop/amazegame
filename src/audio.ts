export class SoundManager {
  private static ctx: AudioContext | null = null;
  private static enabled: boolean = true;

  public static init(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public static toggleMute(): boolean {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  public static isMuted(): boolean {
    return !this.enabled;
  }

  public static setMuted(muted: boolean): void {
    this.enabled = !muted;
  }

  private static playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    gainVal: number = 0.15
  ): void {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Falha silenciosa em navegadores com restrições rígidas
    }
  }

  public static playStep(): void {
    this.playTone(130, 'sine', 0.04, 0.06);
  }

  public static playWallHit(): void {
    this.playTone(85, 'triangle', 0.05, 0.1);
  }

  public static playKeyPickup(): void {
    this.playTone(523.25, 'triangle', 0.08, 0.15); // C5
    setTimeout(() => this.playTone(659.25, 'sine', 0.12, 0.15), 70); // E5
  }

  public static playDoorOpen(): void {
    this.playTone(330, 'triangle', 0.15, 0.18);
    setTimeout(() => this.playTone(493.88, 'sine', 0.2, 0.15), 100);
  }

  public static playWingReady(): void {
    this.playTone(880, 'sine', 0.15, 0.18);
    setTimeout(() => this.playTone(1046.5, 'sine', 0.25, 0.18), 120);
  }

  public static playWingJump(): void {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(350, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1100, this.ctx.currentTime + 0.22);
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.22);
    } catch {
      // Ignora falha de sintetizador
    }
  }

  public static playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.2, 0.18), idx * 110);
    });
  }

  public static playButton(): void {
    this.playTone(440, 'sine', 0.04, 0.08);
  }
}
