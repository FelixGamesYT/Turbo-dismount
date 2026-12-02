import { Storage } from './storage.js';

const SETTINGS_KEY = 'global_settings';

export const DEFAULT_SETTINGS = {
  graphics: 'medium', // 'low' | 'medium' | 'high' (medium tuned for Moto G06)
  language: 'pt',     // 'pt' | 'en'
  masterVolume: 0.85,
  sfxVolume: 0.9,
  musicVolume: 0.65,
  showFps: false,
  haptics: true,
  sensitivity: 1.0,
};

export function loadGlobalSettings() {
  const saved = Storage.get(SETTINGS_KEY, {});
  return { ...DEFAULT_SETTINGS, ...(saved || {}) };
}

export function saveGlobalSettings(next) {
  const merged = { ...loadGlobalSettings(), ...next };
  Storage.set(SETTINGS_KEY, merged);
  window.dispatchEvent(new CustomEvent('felix:settings-changed', { detail: merged }));
  return merged;
}

export function getGraphicsProfile(preset = loadGlobalSettings().graphics) {
  const dpr = window.devicePixelRatio || 1;
  switch (preset) {
    case 'low':
      return {
        preset: 'low',
        pixelRatio: Math.min(dpr, 0.9),
        shadows: false,
        shadowMapSize: 512,
        antialias: false,
        maxParticles: 45,
        drawDistance: 130,
        renderScale: 0.85,
      };
    case 'high':
      return {
        preset: 'high',
        pixelRatio: Math.min(dpr, 2.0),
        shadows: true,
        shadowMapSize: 2048,
        antialias: true,
        maxParticles: 240,
        drawDistance: 280,
        renderScale: 1.0,
      };
    case 'medium':
    default:
      return {
        preset: 'medium',
        pixelRatio: Math.min(dpr, 1.35),
        shadows: true,
        shadowMapSize: 1024,
        antialias: true,
        maxParticles: 110,
        drawDistance: 200,
        renderScale: 1.0,
      };
  }
}
