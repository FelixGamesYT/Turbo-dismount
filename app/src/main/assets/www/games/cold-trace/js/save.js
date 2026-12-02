import { Storage } from '../../../shared/storage.js';

const SAVE_KEY = 'cold_save';

export function createFreshSave() {
  return {
    chapter: 1,
    playerPos: { x: 0, y: 1.65, z: 0 },
    playerYaw: 0,
    inventory: [],
    docs: [],
    flags: {
      cellUnlocked: false,
      powerRestored: false,
      circuitSolved: false,
      controlUnlocked: false,
      serverOverride: false,
      secretUnlocked: false,
      coreShutdown: false,
    },
    spokenIds: [],
    timestamp: Date.now(),
  };
}

export function loadColdSave() {
  return Storage.get(SAVE_KEY, null);
}

export function writeColdSave(state) {
  const payload = {
    ...state,
    timestamp: Date.now(),
  };
  Storage.set(SAVE_KEY, payload);
  return payload;
}

export function clearColdSave() {
  Storage.remove(SAVE_KEY);
}
