import { loadGlobalSettings } from '../../../shared/settings.js';
import { getAudioContext } from '../../../shared/audio.js';

export class CarsAudio {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineGain = null;
    this.skidGain = null;
    this.skidFilter = null;
    this.initialized = false;
    this.muted = false;
  }

  init() {
    if (this.initialized) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    this.ctx = ctx;

    // Engine oscillator
    this.engineOsc = ctx.createOscillator();
    this.engineSubOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineSubOsc.type = 'triangle';
    this.engineOsc.frequency.value = 65;
    this.engineSubOsc.frequency.value = 32.5;

    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 380;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc.connect(engineFilter);
    this.engineSubOsc.connect(engineFilter);
    engineFilter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);

    this.engineOsc.start();
    this.engineSubOsc.start();

    // Tire skid white-noise generator
    const bufferSize = ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    this.skidFilter = ctx.createBiquadFilter();
    this.skidFilter.type = 'bandpass';
    this.skidFilter.frequency.value = 1150;
    this.skidFilter.Q.value = 3.5;

    this.skidGain = ctx.createGain();
    this.skidGain.gain.value = 0;

    noiseSrc.connect(this.skidFilter);
    this.skidFilter.connect(this.skidGain);
    this.skidGain.connect(ctx.destination);
    noiseSrc.start();

    this.initialized = true;
  }

  _vol(type = 'sfx') {
    const s = loadGlobalSettings();
    if (this.muted) return 0;
    const sub = type === 'music' ? s.musicVolume : s.sfxVolume;
    return Math.max(0, Math.min(1, s.masterVolume * sub));
  }

  updateEngine(speedKmh, throttle, isSkidding, timeScale = 1.0, active = true) {
    if (!this.initialized || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    const now = this.ctx.currentTime;
    const vol = this._vol('sfx');

    if (!active || vol <= 0.01) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      this.skidGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const rpmRatio = Math.min(1, Math.abs(speedKmh) / 140);
    const pitch = (52 + rpmRatio * 145 + Math.abs(throttle) * 28) * (0.55 + 0.45 * timeScale);
    this.engineOsc.frequency.setTargetAtTime(pitch, now, 0.05);
    this.engineSubOsc.frequency.setTargetAtTime(pitch * 0.5, now, 0.05);

    const engVol = vol * (0.045 + Math.abs(throttle) * 0.045 + rpmRatio * 0.03);
    this.engineGain.gain.setTargetAtTime(engVol, now, 0.06);

    const skidVol = isSkidding ? vol * 0.06 : 0;
    this.skidGain.gain.setTargetAtTime(skidVol, now, 0.04);
  }

  playImpact(intensity = 0.6) {
    this.init();
    if (!this.ctx) return;
    const vol = this._vol('sfx') * Math.min(1, intensity);
    if (vol <= 0.01) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140 + intensity * 80, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);

    gain.gain.setValueAtTime(vol * 0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playGlassShatter() {
    this.init();
    if (!this.ctx) return;
    const vol = this._vol('sfx');
    if (vol <= 0.01) return;
    const now = this.ctx.currentTime;

    [1680, 2350, 3120, 3980].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.02;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t0 + 0.14);
      gain.gain.setValueAtTime(vol * 0.1, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    });
  }

  playCartoonPop() {
    this.init();
    if (!this.ctx) return;
    const vol = this._vol('sfx');
    if (vol <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.08);
    gain.gain.setValueAtTime(vol * 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  dispose() {
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
    } catch {}
    this.initialized = false;
  }
}
