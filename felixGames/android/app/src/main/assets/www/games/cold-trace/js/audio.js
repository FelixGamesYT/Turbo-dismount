import { loadGlobalSettings } from '../../../shared/settings.js';
import { getAudioContext } from '../../../shared/audio.js';

export class ColdAudio {
  constructor() {
    this.ctx = null;
    this.droneOsc = null;
    this.droneSub = null;
    this.droneGain = null;
    this.started = false;
    this.stepTimer = 0;
  }

  init() {
    if (this.started) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    this.ctx = ctx;

    // Deep eerie underground facility drone
    this.droneOsc = ctx.createOscillator();
    this.droneSub = ctx.createOscillator();
    this.droneOsc.type = 'sawtooth';
    this.droneSub.type = 'sine';
    this.droneOsc.frequency.value = 54;
    this.droneSub.frequency.value = 36;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 140;

    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0;

    this.droneOsc.connect(filter);
    this.droneSub.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(ctx.destination);

    this.droneOsc.start();
    this.droneSub.start();
    this.started = true;
  }

  _vol(type = 'sfx') {
    const s = loadGlobalSettings();
    const sub = type === 'music' ? s.musicVolume : s.sfxVolume;
    return Math.max(0, Math.min(1, s.masterVolume * sub));
  }

  updateAmbience(dt, moving, sprinting, active = true) {
    if (!this.started || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    const now = this.ctx.currentTime;
    const mVol = active ? this._vol('music') * 0.14 : 0;
    this.droneGain.gain.setTargetAtTime(mVol, now, 0.2);

    if (active && moving) {
      this.stepTimer -= dt * (sprinting ? 1.55 : 1.0);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.48;
        this.playFootstep(sprinting);
      }
    } else {
      this.stepTimer = 0.12;
    }
  }

  playFootstep(heavy = false) {
    if (!this.ctx) return;
    const vol = this._vol('sfx') * (heavy ? 0.14 : 0.08);
    if (vol <= 0.005) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 105 : 85, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.07);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playDoorSlide() {
    this.init();
    if (!this.ctx) return;
    const vol = this._vol('sfx') * 0.18;
    if (vol <= 0.005) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(62, now + 0.45);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playBeep(freq = 720, duration = 0.08) {
    this.init();
    if (!this.ctx) return;
    const vol = this._vol('sfx') * 0.14;
    if (vol <= 0.005) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playAlarmPulse() {
    this.init();
    if (!this.ctx) return;
    const vol = this._vol('sfx') * 0.16;
    if (vol <= 0.005) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.linearRampToValueAtTime(320, now + 0.35);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  speakAI(text, lang = 'pt', mood = 'cold') {
    this.playBeep(mood === 'manipulative' ? 390 : mood === 'curious' ? 880 : 620, 0.11);
    try {
      if ('speechSynthesis' in window && this._vol('sfx') > 0.05) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang === 'en' ? 'en-US' : 'pt-BR';
        utter.volume = Math.min(1, this._vol('sfx'));
        utter.pitch = mood === 'manipulative' ? 0.72 : mood === 'curious' ? 1.15 : 0.88;
        utter.rate = mood === 'cold' ? 0.94 : 1.0;
        window.speechSynthesis.speak(utter);
      }
    } catch {}
  }

  dispose() {
    try {
      this.droneOsc?.stop();
      this.droneSub?.stop();
      window.speechSynthesis?.cancel();
    } catch {}
    this.started = false;
  }
}
