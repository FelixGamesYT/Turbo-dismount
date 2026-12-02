import { Storage } from '../../../shared/storage.js';

const SAVE_KEY = 'cars_save';

export const DEFAULT_KEYBINDS = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  handbrake: 'Space',
  eject: 'KeyE',
  camera: 'KeyC',
  slowmo: 'KeyT',
  reset: 'KeyR',
};

export function loadCarsSave() {
  const raw = Storage.get(SAVE_KEY, {});
  return {
    highScore: raw?.highScore || 0,
    totalPoints: raw?.totalPoints || 0,
    records: raw?.records || {}, // key: `${mapId}_${modeId}` -> bestScore
    selectedVehicle: raw?.selectedVehicle || 'compact',
    selectedMap: raw?.selectedMap || 'city',
    selectedMode: raw?.selectedMode || 'destruction',
    customization: raw?.customization || {
      color: '#ff5a1f',
      rimColor: '#e2e8f0',
      turboLevel: 1,
      suspensionStiffness: 1.0,
    },
    keybinds: { ...DEFAULT_KEYBINDS, ...(raw?.keybinds || {}) },
    mobileControlStyle: raw?.mobileControlStyle || 'wheel', // 'wheel' | 'buttons'
  };
}

export function saveCarsData(partial) {
  const current = loadCarsSave();
  const next = {
    ...current,
    ...partial,
    customization: { ...current.customization, ...(partial.customization || {}) },
    keybinds: { ...current.keybinds, ...(partial.keybinds || {}) },
    records: { ...current.records, ...(partial.records || {}) },
  };
  Storage.set(SAVE_KEY, next);
  return next;
}

export function recordModeScore(mapId, modeId, score) {
  const current = loadCarsSave();
  const key = `${mapId}_${modeId}`;
  const prevBest = current.records[key] || 0;
  const bestForMode = Math.max(prevBest, Math.floor(score));
  const newHigh = Math.max(current.highScore || 0, Math.floor(score));
  return saveCarsData({
    highScore: newHigh,
    totalPoints: (current.totalPoints || 0) + Math.floor(score),
    records: { [key]: bestForMode },
  });
}
