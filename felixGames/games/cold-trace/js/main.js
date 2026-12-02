import * as THREE from '../../../lib/three.module.js';
import { applyIBL } from '../../../assets/materials/assetLibrary.js';
import { getGraphicsProfile, loadGlobalSettings, saveGlobalSettings } from '../../../shared/settings.js';
import { bindViewportResize, showToast, toggleAppFullscreen } from '../../../shared/ui.js';
import { unlockAudioOnGesture, playUiTone } from '../../../shared/audio.js';

import { t, getLang } from './localization.js';
import { createFreshSave, loadColdSave, writeColdSave } from './save.js';
import { ColdAudio } from './audio.js';
import { DOCUMENTS, getObjectiveText } from './narrative.js';
import { AriaAI } from './ai.js';
import { FacilityBuilder } from './facility.js';
import { PlayerController } from './player.js';
import { FirstPersonMovement } from './movement.js';
import { PuzzleOverlay } from './puzzles.js';
import { InteractionManager } from './interactions.js';

unlockAudioOnGesture();

const canvas = document.getElementById('cold-canvas');
const els = {
  menu: document.getElementById('cold-menu'),
  settings: document.getElementById('cold-settings'),
  hud: document.getElementById('cold-hud'),
  pause: document.getElementById('cold-pause'),
  invModal: document.getElementById('cold-inventory'),
  endingModal: document.getElementById('cold-ending'),
  btnContinue: document.getElementById('btn-cold-continue'),
  objText: document.getElementById('hud-objective'),
  staminaBar: document.getElementById('hud-stamina-fill'),
  promptBox: document.getElementById('hud-interact-prompt'),
  crosshair: document.getElementById('hud-crosshair'),
  subtitles: document.getElementById('hud-subtitles'),
  fpsBadge: document.getElementById('hud-cold-fps'),
  notifyBox: document.getElementById('hud-notify'),
};

let renderer, scene, camera;
let facility, player, movement, ai, puzzles, interactions;
const audio = new ColdAudio();

let gameState = 'menu'; // 'menu' | 'playing' | 'paused' | 'puzzle' | 'inventory' | 'ending'
let activeSave = createFreshSave();
let lastTime = performance.now();
let fpsAcc = 0;
let fpsFrames = 0;

function initThree() {
  const profile = getGraphicsProfile();
  renderer = new THREE.WebGLRenderer({ canvas, antialias: profile.antialias, powerPreference: 'high-performance' });
  renderer.setPixelRatio(profile.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03070f);
  scene.fog = new THREE.FogExp2(0x03070f, 0.085);
  applyIBL(renderer, scene, profile.preset === 'low' ? 0.2 : 0.38);

  camera = new THREE.PerspectiveCamera(68, window.innerWidth / Math.max(1, window.innerHeight), 0.1, profile.drawDistance);
}

function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.getAttribute('data-i18n');
    el.textContent = t(k);
  });
  const saved = loadColdSave();
  els.btnContinue.disabled = !saved;
  els.btnContinue.style.opacity = saved ? '1' : '0.45';
  if (activeSave) {
    els.objText.textContent = getObjectiveText(activeSave.flags);
  }
}

function showNotify(msg) {
  els.notifyBox.textContent = msg;
  els.notifyBox.classList.remove('hidden');
  clearTimeout(showNotify._t);
  showNotify._t = setTimeout(() => els.notifyBox.classList.add('hidden'), 3200);
}

function cleanupWorld() {
  movement?.dispose();
  player?.dispose();
  facility?.dispose();
  movement = player = facility = interactions = null;
}

function persistProgress() {
  if (!player || !activeSave) return;
  activeSave.playerPos = {
    x: +player.position.x.toFixed(2),
    y: +player.position.y.toFixed(2),
    z: +player.position.z.toFixed(2),
  };
  activeSave.playerYaw = +player.yaw.toFixed(3);
  activeSave.inventory = [...player.inventory];
  activeSave.docs = [...player.docs];
  activeSave.spokenIds = ai ? ai.getSpokenList() : [];
  writeColdSave(activeSave);
}

let startingSession = false;
async function startSession(useSaved = false) {
  if (startingSession) return;
  startingSession = true;
  try {
    cleanupWorld();
    const profile = getGraphicsProfile();
    renderer.setPixelRatio(profile.pixelRatio);

    activeSave = useSaved && loadColdSave() ? loadColdSave() : createFreshSave();
    facility = new FacilityBuilder(scene);
    await facility.build(activeSave.flags, profile.maxParticles);

  player = new PlayerController(camera, scene);
  player.position.set(activeSave.playerPos.x, 1.65, activeSave.playerPos.z);
  player.yaw = activeSave.playerYaw || 0;
  player.inventory = [...(activeSave.inventory || [])];
  player.docs = [...(activeSave.docs || [])];

  // Hide already picked-up fuse
  if (player.hasItem('fuse')) {
    const f = facility.interactables.find((x) => x.id === 'item_fuse');
    if (f) {
      f.active = false;
      f.mesh.visible = false;
    }
  }

  ai = new AriaAI(
    audio,
    (text, mood) => {
      if (!text) {
        els.subtitles.classList.add('hidden');
        return;
      }
      els.subtitles.textContent = text;
      els.subtitles.dataset.mood = mood;
      els.subtitles.classList.remove('hidden');
    },
    () => {}
  );
  ai.loadSpoken(activeSave.spokenIds || []);

  puzzles = new PuzzleOverlay(audio, () => {
    if (gameState === 'puzzle') {
      gameState = 'playing';
      movement.setEnabled(true);
    }
  });

  interactions = new InteractionManager(player, facility, ai, puzzles, audio, activeSave, {
    onOpenPuzzle: () => {
      gameState = 'puzzle';
      movement.setEnabled(false);
    },
    onProgress: () => {
      els.objText.textContent = getObjectiveText(activeSave.flags);
      persistProgress();
    },
    onNotify: (msg) => showNotify(msg),
    onEnding: () => showEnding(),
  });

  movement = new FirstPersonMovement(canvas, player, facility, {
    onInteract: () => gameState === 'playing' && interactions.interact(),
    onFlashlight: () => {
      audio.playBeep(500, 0.04);
      player.toggleFlashlight();
    },
    onInventory: () => toggleInventory(),
    onPause: () => togglePause(),
  });

  audio.init();
  els.menu.classList.add('hidden');
  els.settings.classList.add('hidden');
  els.pause.classList.add('hidden');
  els.endingModal.classList.add('hidden');
  els.invModal.classList.add('hidden');
  els.hud.classList.remove('hidden');

  els.objText.textContent = getObjectiveText(activeSave.flags);
  gameState = 'playing';
  movement.setEnabled(true);

    if (!useSaved) {
      setTimeout(() => ai?.trigger('wake_up'), 600);
    }
  } finally {
    startingSession = false;
  }
}

function togglePause() {
  if (gameState === 'playing') {
    gameState = 'paused';
    movement?.setEnabled(false);
    audio.updateAmbience(0, false, false, false);
    els.pause.classList.remove('hidden');
  } else if (gameState === 'paused') {
    gameState = 'playing';
    els.pause.classList.add('hidden');
    movement?.setEnabled(true);
  }
}

function toggleInventory() {
  if (gameState === 'playing') {
    gameState = 'inventory';
    movement?.setEnabled(false);
    renderInventory();
    els.invModal.classList.remove('hidden');
  } else if (gameState === 'inventory') {
    gameState = 'playing';
    els.invModal.classList.add('hidden');
    movement?.setEnabled(true);
  }
}

function renderInventory() {
  const lang = getLang();
  const invList = document.getElementById('inv-items-list');
  const docsList = document.getElementById('inv-docs-list');

  if (!player.inventory.length) {
    invList.innerHTML = `<p class="empty-msg">${t('emptyInv')}</p>`;
  } else {
    invList.innerHTML = player.inventory
      .map((id) => `<div class="inv-chip">${id === 'fuse' ? (lang === 'en' ? 'Industrial Fuse' : 'Fusível Industrial') : id}</div>`)
      .join('');
  }

  if (!player.docs.length) {
    docsList.innerHTML = `<p class="empty-msg">${t('emptyDocs')}</p>`;
  } else {
    docsList.innerHTML = player.docs
      .map((id) => {
        const doc = DOCUMENTS[id];
        if (!doc) return '';
        return `<div class="doc-card"><strong>${doc.title[lang]}</strong><p>${doc.body[lang]}</p></div>`;
      })
      .join('');
  }
}

function showEnding() {
  gameState = 'ending';
  movement?.setEnabled(false);
  audio.updateAmbience(0, false, false, false);
  persistProgress();
  document.getElementById('ending-title').textContent = t('endingTitle');
  document.getElementById('ending-desc').textContent = t('endingText');
  els.hud.classList.add('hidden');
  els.endingModal.classList.remove('hidden');
}

function backToMenu() {
  gameState = 'menu';
  audio.updateAmbience(0, false, false, false);
  cleanupWorld();
  els.hud.classList.add('hidden');
  els.pause.classList.add('hidden');
  els.invModal.classList.add('hidden');
  els.endingModal.classList.add('hidden');
  els.menu.classList.remove('hidden');
  applyI18n();
}

// --- Event Wiring ---
initThree();
applyI18n();

document.getElementById('btn-cold-new').addEventListener('click', () => {
  playUiTone('launch');
  startSession(false);
});
els.btnContinue.addEventListener('click', () => {
  if (!loadColdSave()) return;
  playUiTone('launch');
  startSession(true);
});
document.getElementById('btn-cold-settings').addEventListener('click', () => {
  playUiTone('click');
  syncSettingsUI();
  els.settings.classList.remove('hidden');
});
document.getElementById('btn-cold-close-settings').addEventListener('click', () => {
  playUiTone('back');
  els.settings.classList.add('hidden');
});
document.getElementById('btn-cold-fs').addEventListener('click', () => {
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'felix:request-fullscreen' }, '*');
  } else {
    toggleAppFullscreen();
  }
});
document.getElementById('btn-cold-hub').addEventListener('click', () => {
  playUiTone('back');
  audio.dispose();
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'felix:exit-game' }, '*');
  } else {
    window.location.href = '../../index.html';
  }
});

// HUD touch buttons
document.getElementById('btn-cold-interact').addEventListener('click', () => {
  if (gameState === 'playing') interactions?.interact();
});
document.getElementById('btn-cold-flash').addEventListener('click', () => {
  if (gameState === 'playing') {
    audio.playBeep(500, 0.04);
    player?.toggleFlashlight();
  }
});
document.getElementById('btn-cold-inv').addEventListener('click', toggleInventory);
document.getElementById('btn-cold-pause').addEventListener('click', togglePause);
document.getElementById('btn-inv-close').addEventListener('click', toggleInventory);

// Pause buttons
document.getElementById('btn-pause-resume').addEventListener('click', togglePause);
document.getElementById('btn-pause-save').addEventListener('click', () => {
  persistProgress();
  showToast(t('savedToast'));
});
document.getElementById('btn-pause-restart').addEventListener('click', () => startSession(false));
document.getElementById('btn-pause-menu').addEventListener('click', backToMenu);

// Ending buttons
document.getElementById('btn-end-replay').addEventListener('click', () => startSession(false));
document.getElementById('btn-end-menu').addEventListener('click', backToMenu);

// Settings controls
function syncSettingsUI() {
  const s = loadGlobalSettings();
  document.querySelectorAll('#cold-seg-lang button').forEach((b) => {
    b.classList.toggle('active', b.dataset.val === s.language);
  });
  document.querySelectorAll('#cold-seg-gfx button').forEach((b) => {
    b.classList.toggle('active', b.dataset.val === s.graphics);
  });
  document.getElementById('cold-range-sens').value = Math.round((s.sensitivity || 1) * 100);
}

document.querySelectorAll('#cold-seg-lang button').forEach((b) => {
  b.addEventListener('click', () => {
    saveGlobalSettings({ language: b.dataset.val });
    syncSettingsUI();
    applyI18n();
    window.parent?.postMessage({ type: 'felix:settings-updated' }, '*');
  });
});
document.querySelectorAll('#cold-seg-gfx button').forEach((b) => {
  b.addEventListener('click', () => {
    saveGlobalSettings({ graphics: b.dataset.val });
    syncSettingsUI();
    const profile = getGraphicsProfile();
    renderer.setPixelRatio(profile.pixelRatio);
  });
});
document.getElementById('cold-range-sens').addEventListener('input', (e) => {
  saveGlobalSettings({ sensitivity: Number(e.target.value) / 100 });
});

bindViewportResize((w, h) => {
  if (renderer && camera) {
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
});

window.onFelixBackPressed = () => {
  if (gameState === 'puzzle') {
    puzzles?.close();
    return;
  }
  if (gameState === 'inventory') {
    toggleInventory();
    return;
  }
  if (gameState === 'playing' || gameState === 'paused') {
    togglePause();
    return;
  }
  if (!els.settings.classList.contains('hidden')) {
    els.settings.classList.add('hidden');
    return;
  }
  if (gameState === 'ending') {
    backToMenu();
    return;
  }
  audio.dispose();
  window.parent?.postMessage({ type: 'felix:exit-game' }, '*');
};

// Trigger narrative location beats as player explores
function checkStoryTriggers() {
  if (!player || !ai) return;
  const p = player.position;
  if (p.z > 7 && p.z < 12 && Math.abs(p.x) < 2.5) {
    ai.trigger('corridor_cam');
  }
  if (p.x > 4 && p.z > 17) {
    ai.trigger('obs_taunt');
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const gs = loadGlobalSettings();
  if (gs.showFps) {
    fpsAcc += dt;
    fpsFrames++;
    if (fpsAcc >= 0.5) {
      els.fpsBadge.textContent = `${Math.round(fpsFrames / fpsAcc)} FPS`;
      els.fpsBadge.classList.remove('hidden');
      fpsAcc = 0;
      fpsFrames = 0;
    }
  } else {
    els.fpsBadge.classList.add('hidden');
  }

  if (gameState === 'playing' && movement && facility && player) {
    const moveState = movement.update(dt);
    audio.updateAmbience(dt, moveState.moving, moveState.sprinting, true);
    facility.update(dt, player.position, ai?.currentMood || 'cold');
    ai?.update(dt);
    checkStoryTriggers();

    const target = interactions.findTarget();
    if (target) {
      els.crosshair.classList.add('active');
      els.promptBox.textContent = `[E] ${interactions.getPromptLabel()}`;
      els.promptBox.classList.remove('hidden');
    } else {
      els.crosshair.classList.remove('active');
      els.promptBox.classList.add('hidden');
    }

    els.staminaBar.style.width = `${Math.round(player.stamina)}%`;
    renderer.render(scene, camera);
  } else if (facility && gameState !== 'menu') {
    renderer.render(scene, camera);
  }
}

requestAnimationFrame(animate);
window.parent?.postMessage({ type: 'felix:ready' }, '*');
