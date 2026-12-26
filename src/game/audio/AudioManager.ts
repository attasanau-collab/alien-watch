/**
 * Procedural Sci-Fi Web Audio Manager.
 * Generates 100% original synthesized SFX & ambient music with zero external copyrighted assets.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmOscs: OscillatorNode[] = [];
  private bgmRunning = false;

  private masterVolume = 0.7;
  private musicVolume = 0.4;
  private sfxVolume = 0.8;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSettings(master: number, music: number, sfx: number, muted: boolean) {
    this.masterVolume = master;
    this.musicVolume = music;
    this.sfxVolume = sfx;
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.masterGain || !this.musicGain || !this.sfxGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.25, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
  }

  public startAmbientMusic() {
    if (this.bgmRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    this.bgmRunning = true;

    // Deep sci-fi space chord pad (D2, A2, F3, A3) with subtle LFO modulation
    const freqs = [73.42, 110.0, 146.83, 220.0];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.connect(this.musicGain);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    this.bgmOscs.push(lfo);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      gain.gain.value = idx === 0 ? 0.22 : 0.11;
      osc.connect(gain);
      gain.connect(filter);
      osc.start();
      this.bgmOscs.push(osc);
    });
  }

  public stopAmbientMusic() {
    this.bgmOscs.forEach((o) => {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // ignore
      }
    });
    this.bgmOscs = [];
    this.bgmRunning = false;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    vol = 0.25,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private noiseBurst(duration: number, vol = 0.18, filterFreq = 900) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    gain.gain.value = vol;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start();
  }

  public playFootstep() {
    this.noiseBurst(0.055, 0.06, 360 + Math.random() * 140);
  }

  public playJump() {
    this.tone(180, 440, 0.16, 'triangle', 0.16);
  }

  public playAttack(combo = 1) {
    const base = 220 + combo * 55;
    this.tone(base, base * 0.45, 0.12, 'sawtooth', 0.18);
    this.noiseBurst(0.09, 0.14, 1400);
  }

  public playSkill(isUltimate = false) {
    if (isUltimate) {
      this.tone(110, 680, 0.42, 'sawtooth', 0.28);
      this.tone(620, 90, 0.65, 'square', 0.24, 0.16);
      this.noiseBurst(0.55, 0.26, 750);
    } else {
      this.tone(420, 160, 0.24, 'sawtooth', 0.2);
      this.tone(640, 980, 0.18, 'sine', 0.16, 0.04);
      this.noiseBurst(0.18, 0.16, 1800);
    }
  }

  public playWatchOpen() {
    this.tone(360, 720, 0.12, 'sine', 0.2);
    this.tone(720, 1080, 0.16, 'triangle', 0.2, 0.09);
  }

  public playWatchDial() {
    this.tone(860, 1180, 0.055, 'sine', 0.16);
  }

  public playTransform() {
    // Iconic original Alien Watch activation & surge sound
    this.tone(240, 960, 0.28, 'sawtooth', 0.22);
    this.tone(520, 1480, 0.35, 'triangle', 0.24, 0.12);
    this.tone(180, 62, 0.55, 'sine', 0.3, 0.32);
    this.noiseBurst(0.45, 0.24, 1200);
  }

  public playRevert() {
    this.tone(780, 220, 0.3, 'triangle', 0.2);
    this.tone(420, 140, 0.25, 'sine', 0.18, 0.12);
  }

  public playHit() {
    this.tone(150, 55, 0.11, 'square', 0.2);
    this.noiseBurst(0.08, 0.18, 650);
  }

  public playPlayerHurt() {
    this.tone(220, 75, 0.22, 'sawtooth', 0.26);
  }

  public playEnemyDeath() {
    this.tone(320, 65, 0.32, 'sawtooth', 0.22);
    this.noiseBurst(0.25, 0.2, 520);
  }

  public playBossRoar() {
    this.tone(130, 48, 0.9, 'sawtooth', 0.32);
    this.tone(195, 72, 0.85, 'square', 0.18, 0.08);
    this.noiseBurst(0.75, 0.24, 340);
  }

  public playCollect() {
    this.tone(523, 784, 0.12, 'sine', 0.22);
    this.tone(784, 1046, 0.18, 'triangle', 0.22, 0.09);
  }

  public playMissionComplete() {
    this.tone(440, 440, 0.14, 'triangle', 0.22, 0);
    this.tone(554, 554, 0.14, 'triangle', 0.22, 0.12);
    this.tone(659, 659, 0.14, 'triangle', 0.22, 0.24);
    this.tone(880, 880, 0.36, 'sine', 0.26, 0.36);
  }
}

export const audioManager = new SoundEngine();
