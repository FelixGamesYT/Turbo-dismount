import * as THREE from '../../../lib/three.module.js';
import { applyIBL, preloadAllAssets } from '../../../assets/materials/assetLibrary.js';
import { getGraphicsProfile, loadGlobalSettings } from '../../../shared/settings.js';
import { NativeBridge, bindViewportResize, showToast, toggleAppFullscreen } from '../../../shared/ui.js';
import { unlockAudioOnGesture, playUiTone } from '../../../shared/audio.js';

import { ensureRapier, PhysicsWorld } from './physics.js';
import { VEHICLE_CATALOG, getVehicleSpec, VehicleRig } from './vehicles.js';
import { CrashDummy } from './characters.js';
import { DestructionSystem } from './destruction.js';
import { MAP_CATALOG, MapBuilder, getMapSpec } from './maps.js';
import { CameraController } from './cameras.js';
import { ScoreManager } from './scoring.js';
import { ReplayRecorder } from './replay.js';
import { CarsControls } from './controls.js';
import { CarsAudio } from './audio.js';
import { GAME_MODES, GameplaySession } from './gameplay.js';
import { loadCarsSave, saveCarsData, recordModeScore, DEFAULT_KEYBINDS } from './save.js';
import { GarageShowroom } from './garage3d.js';
import { MapPreview3D } from './mapPreview3d.js';

unlockAudioOnGesture();

const canvas = document.getElementById('game-canvas');
const els = {
  menuScreen: document.getElementById('cars-menu'),
  garageScreen: document.getElementById('cars-garage'),
  garageDrawer: document.getElementById('garage-drawer'),
  mapsScreen: document.getElementById('cars-maps'),
  settingsScreen: document.getElementById('cars-settings'),
  hud: document.getElementById('cars-hud'),
  pauseModal: document.getElementById('cars-pause'),
  resultsModal: document.getElementById('cars-results'),
  replayBar: document.getElementById('replay-bar'),
  hudScore: document.getElementById('hud-score'),
  hudCombo: document.getElementById('hud-combo'),
  hudSpeed: document.getElementById('hud-speed'),
  hudTimer: document.getElementById('hud-timer'),
  hudCamera: document.getElementById('hud-camera-label'),
  hudFeed: document.getElementById('hud-feed'),
  hudFps: document.getElementById('hud-fps'),
  hudRacePill: document.getElementById('hud-race-pill'),
  hudRaceCp: document.getElementById('hud-race-cp'),
  raceArrow: document.getElementById('race-arrow'),
  btnSteerMode: document.getElementById('btn-steer-mode'),
  btnSandboxSpawn: document.getElementById('btn-spawn-prop'),
  slowmoBadge: document.getElementById('slowmo-badge'),
};

let saveData = loadCarsSave();
let renderer, scene, threeCam;
let physics, mapBuilder, vehicle, dummy, destruction, cameraCtrl, scorer, replay, controls, session;
let garageShowroom, mapPreview;
const audio = new CarsAudio();

let gameState = 'menu'; // 'menu' | 'garage' | 'maps' | 'settings' | 'playing' | 'paused' | 'replay' | 'results'
let slowMo = false;
let lastTime = performance.now();
let fpsAcc = 0;
let fpsFrames = 0;

// Interactive preview pointer tracking (Garage + Map Selection)
const previewPointers = new Map();
let lastPinchDist = null;

function initRenderer() {
  const profile = getGraphicsProfile();
  renderer = new THREE.WebGLRenderer({ canvas, antialias: profile.antialias, powerPreference: 'high-performance' });
  renderer.setPixelRatio(profile.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = profile.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  scene = new THREE.Scene();
  applyIBL(renderer, scene, profile.preset === 'low' ? 0.35 : 0.72);
  threeCam = new THREE.PerspectiveCamera(58, window.innerWidth / Math.max(1, window.innerHeight), 0.2, profile.drawDistance);
  cameraCtrl = new CameraController(threeCam);

  garageShowroom = new GarageShowroom(scene, threeCam);
  mapPreview = new MapPreview3D(scene, threeCam);
}

function showOnlyScreen(screenEl) {
  [els.menuScreen, els.garageScreen, els.mapsScreen, els.settingsScreen].forEach((el) => {
    el.classList.toggle('hidden', el !== screenEl);
  });
}

function updateMenuSummary() {
  saveData = loadCarsSave();
  const v = getVehicleSpec(saveData.selectedVehicle);
  const m = getMapSpec(saveData.selectedMap);
  const md = GAME_MODES.find((x) => x.id === saveData.selectedMode) || GAME_MODES[0];

  document.getElementById('menu-vehicle-name').textContent = v.name;
  document.getElementById('menu-map-name').textContent = m.name;
  document.getElementById('menu-mode-name').textContent = md.name;
  document.getElementById('menu-highscore').textContent = `Recorde Global: ${saveData.highScore.toLocaleString()} pts`;

  const modeGroup = document.getElementById('mode-pills');
  modeGroup.innerHTML = '';
  GAME_MODES.forEach((mode) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill-btn' + (mode.id === saveData.selectedMode ? ' active' : '');
    btn.textContent = mode.name;
    btn.addEventListener('click', () => {
      playUiTone('click');
      saveData = saveCarsData({ selectedMode: mode.id });
      updateMenuSummary();
    });
    modeGroup.appendChild(btn);
  });
}

// --- 3D GARAGE SHOWROOM ---
async function openGarage() {
  gameState = 'garage';
  mapPreview.clear();
  garageShowroom.enter();
  showOnlyScreen(els.garageScreen);
  await refreshGarageUI(true);
}

async function refreshGarageUI(reloadModel = true) {
  saveData = loadCarsSave();
  const v = getVehicleSpec(saveData.selectedVehicle);
  const profile = getGraphicsProfile();

  if (reloadModel) {
    await garageShowroom.setVehicle(v, saveData.customization, profile.shadows);
  }

  // Specs display
  document.getElementById('g-spec-name').textContent = v.name;
  document.getElementById('g-spec-desc').textContent = v.desc;
  document.getElementById('g-spec-speed').textContent = `${Math.round(v.maxSpeed * 3 * (1 + ((saveData.customization.turboLevel || 1) - 1) * 0.16))} km/h`;
  document.getElementById('g-spec-mass').textContent = `${v.mass} kg`;
  document.getElementById('g-spec-accel').textContent = v.accelRating;
  document.getElementById('g-spec-susp').textContent = v.suspType;
  document.getElementById('g-spec-handling').textContent = v.handling;

  // Vehicle list inside collapsible drawer
  const list = document.getElementById('garage-vehicle-list');
  list.innerHTML = '';
  VEHICLE_CATALOG.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'drawer-item' + (item.id === saveData.selectedVehicle ? ' active' : '');
    btn.innerHTML = `
      <span class="dot" style="background:${item.defaultColor}"></span>
      <div>
        <strong>${item.name}</strong>
        <small>${item.maxSpeed * 3} km/h • ${item.mass} kg</small>
      </div>
    `;
    btn.addEventListener('click', async () => {
      playUiTone('click');
      saveData = saveCarsData({
        selectedVehicle: item.id,
        customization: { color: item.defaultColor },
      });
      await refreshGarageUI(true);
      updateMenuSummary();
    });
    list.appendChild(btn);
  });

  // Paint & Rim swatches
  const paintColors = ['#ff5a1f', '#38bdf8', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#f8fafc', '#1e293b'];
  const paintRow = document.getElementById('paint-swatches');
  paintRow.innerHTML = '';
  paintColors.forEach((hex) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'color-dot' + (saveData.customization.color === hex ? ' active' : '');
    b.style.background = hex;
    b.addEventListener('click', () => {
      playUiTone('click');
      saveData = saveCarsData({ customization: { color: hex } });
      refreshGarageUI(true);
    });
    paintRow.appendChild(b);
  });

  const rimColors = ['#e2e8f0', '#18181b', '#facc15', '#ff5a1f', '#38bdf8'];
  const rimRow = document.getElementById('rim-swatches');
  rimRow.innerHTML = '';
  rimColors.forEach((hex) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'color-dot' + ((saveData.customization.rimColor || '#e2e8f0') === hex ? ' active' : '');
    b.style.background = hex;
    b.addEventListener('click', () => {
      playUiTone('click');
      saveData = saveCarsData({ customization: { rimColor: hex } });
      refreshGarageUI(true);
    });
    rimRow.appendChild(b);
  });

  document.getElementById('range-turbo').value = saveData.customization.turboLevel || 1;
  document.getElementById('lbl-turbo').textContent = `Nível ${saveData.customization.turboLevel || 1}`;
  document.getElementById('range-susp').value = Math.round((saveData.customization.suspensionStiffness || 1) * 100);
}

// --- 3D MAP SELECTION PREVIEW ---
async function openMapSelection() {
  gameState = 'maps';
  garageShowroom.leave();
  showOnlyScreen(els.mapsScreen);
  await refreshMapsUI(true);
}

async function refreshMapsUI(reloadScene = true) {
  saveData = loadCarsSave();
  const m = getMapSpec(saveData.selectedMap);
  const rec = saveData.records[`${m.id}_${saveData.selectedMode}`] || 0;

  document.getElementById('map-prev-name').textContent = m.name;
  document.getElementById('map-prev-desc').textContent = m.desc;
  document.getElementById('map-prev-terrain').textContent = m.terrainType;
  document.getElementById('map-prev-obstacles').textContent = m.obstacles;
  document.getElementById('map-prev-record').textContent = `Recorde (${saveData.selectedMode.toUpperCase()}): ${rec.toLocaleString()} pts`;

  const tabs = document.getElementById('map-tabs');
  tabs.innerHTML = '';
  MAP_CATALOG.forEach((item) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pill-btn' + (item.id === saveData.selectedMap ? ' active' : '');
    b.textContent = item.name;
    b.addEventListener('click', async () => {
      playUiTone('click');
      saveData = saveCarsData({ selectedMap: item.id });
      await refreshMapsUI(true);
      updateMenuSummary();
    });
    tabs.appendChild(b);
  });

  if (reloadScene) {
    await mapPreview.loadMap(saveData.selectedMap);
  }
}

async function returnToMainMenu() {
  gameState = 'menu';
  garageShowroom.leave();
  mapPreview.clear();
  showOnlyScreen(els.menuScreen);
  updateMenuSummary();
  // Live 3D backdrop: load current vehicle in current map on menu!
  await openMenuBackdrop();
}

async function openMenuBackdrop() {
  if (gameState !== 'menu') return;
  saveData = loadCarsSave();
  await garageShowroom.enter();
  const v = getVehicleSpec(saveData.selectedVehicle);
  await garageShowroom.setVehicle(v, saveData.customization, getGraphicsProfile().shadows);
  garageShowroom.autoRotate = true;
}

function updateMobileStyleUI() {
  saveData = loadCarsSave();
  const isBtns = saveData.mobileControlStyle === 'buttons';
  controls?.setMobileStyle(saveData.mobileControlStyle);
  if (els.btnSteerMode) els.btnSteerMode.textContent = isBtns ? 'Botões ◀▶' : 'Volante';
  const sBtn = document.getElementById('btn-settings-mobile-style');
  if (sBtn) sBtn.textContent = isBtns ? 'Botões ◀ ▶' : 'Volante Virtual';
}

function renderKeybindsSettings() {
  saveData = loadCarsSave();
  updateMobileStyleUI();
  const list = document.getElementById('keybinds-list');
  list.innerHTML = '';
  const labels = {
    forward: 'Acelerar',
    backward: 'Ré',
    left: 'Virar Esquerda',
    right: 'Virar Direita',
    handbrake: 'Freio de Mão',
    eject: 'Ejetar Boneco',
    camera: 'Trocar Câmera',
    slowmo: 'Câmera Lenta',
    reset: 'Reiniciar Veículo',
  };
  Object.entries(labels).forEach(([action, label]) => {
    const row = document.createElement('div');
    row.className = 'keybind-row';
    row.innerHTML = `<span>${label}</span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'key-btn';
    btn.textContent = saveData.keybinds[action] || DEFAULT_KEYBINDS[action];
    btn.addEventListener('click', () => {
      btn.textContent = 'Pressione tecla...';
      const onKey = (ev) => {
        ev.preventDefault();
        window.removeEventListener('keydown', onKey);
        saveData = saveCarsData({ keybinds: { [action]: ev.code } });
        controls?.setKeybinds(saveData.keybinds);
        renderKeybindsSettings();
      };
      window.addEventListener('keydown', onKey, { once: true });
    });
    row.appendChild(btn);
    list.appendChild(row);
  });
}

function cleanupSession() {
  session = null;
  vehicle?.dispose();
  dummy?.dispose();
  destruction?.dispose();
  mapBuilder?.dispose();
  physics?.dispose();
  vehicle = dummy = destruction = mapBuilder = physics = null;
}

let startingMatch = false;
async function startMatch() {
  if (startingMatch) return;
  startingMatch = true;
  try {
    await ensureRapier();
    garageShowroom.leave();
    mapPreview.clear();
    cleanupSession();

  saveData = loadCarsSave();
  const profile = getGraphicsProfile();
  renderer.setPixelRatio(profile.pixelRatio);
  renderer.shadowMap.enabled = profile.shadows;

  physics = new PhysicsWorld();
  mapBuilder = new MapBuilder(scene, physics);
  await mapBuilder.build(saveData.selectedMap, profile.shadows, profile.drawDistance);

  const mapSpec = getMapSpec(saveData.selectedMap);
  const spec = getVehicleSpec(saveData.selectedVehicle);
  const spawn = mapSpec.spawnPos || { x: 0, y: 1.8, z: -4 };
  vehicle = new VehicleRig(scene, physics, spec, saveData.customization, spawn, 0);
  await vehicle.loadVisualModel(profile.shadows);
  cameraCtrl.reset(vehicle.root);

  dummy = new CrashDummy(scene, physics);
  await dummy.loadModel(profile.shadows);

  destruction = new DestructionSystem(scene, physics, profile.maxParticles);
  scorer = new ScoreManager();
  replay = new ReplayRecorder(480);

  scorer.onEventCallback = (ev) => {
    const item = document.createElement('div');
    item.className = 'feed-item';
    item.style.borderLeftColor = ev.color;
    item.textContent = `${ev.label} +${ev.points}`;
    els.hudFeed.prepend(item);
    while (els.hudFeed.children.length > 4) els.hudFeed.lastChild.remove();
  };

  session = new GameplaySession({
    vehicle,
    dummy,
    destruction,
    scorer,
    audio,
    cameraCtrl,
    mapBuilder,
    modeId: saveData.selectedMode,
    onVibrate: (ms) => {
      if (loadGlobalSettings().haptics) NativeBridge.vibrate(ms);
    },
    onFinish: (result) => showResults(result),
  });

  physics.onCollision = (_h1, _h2, m1, m2) => {
    if (!m1 || !m2) return;
    const involvesVehicle = m1.tag === 'vehicle' || m2.tag === 'vehicle';
    const other = m1.tag === 'vehicle' ? m2 : m1;
    if (involvesVehicle && other.tag !== 'ground' && other.tag !== 'ramp') {
      const lv = vehicle.body.linvel();
      const vel = new THREE.Vector3(lv.x, lv.y, lv.z);
      const spd = vel.length();
      if (spd > 6.5) {
        const dir = vel.clone().normalize().negate();
        const hitPos = vehicle.root.position.clone().addScaledVector(dir, -1.1).add(new THREE.Vector3(0, 0.35, 0));
        session?.handleImpact(Math.min(1.1, spd / 21), hitPos, dir);
      }
    }
    if ((m1.tag === 'ragdoll' || m2.tag === 'ragdoll') && dummy.getSpeed() > 5.5) {
      scorer.addEvent('IMPACTO DO BONECO!', 220, '#f8fafc');
    }
  };

  audio.init();
  slowMo = false;
  els.slowmoBadge.classList.add('hidden');
  els.hudFeed.innerHTML = '';
  els.btnSandboxSpawn.classList.toggle('hidden', saveData.selectedMode !== 'sandbox');
  els.hudRacePill?.classList.toggle('hidden', saveData.selectedMode !== 'race');
  els.hudCamera.textContent = cameraCtrl.currentMode.label;
  updateMobileStyleUI();

    showOnlyScreen(null);
    els.pauseModal.classList.add('hidden');
    els.resultsModal.classList.add('hidden');
    els.replayBar.classList.add('hidden');
    els.hud.classList.remove('hidden');
    gameState = 'playing';
  } finally {
    startingMatch = false;
  }
}

function showResults(result) {
  gameState = 'results';
  audio.updateEngine(0, 0, false, 1, false);
  const updated = recordModeScore(saveData.selectedMap, saveData.selectedMode, result.score);
  saveData = updated;

  document.getElementById('res-title').textContent = result.success ? 'SESSÃO CONCLUÍDA!' : 'FIM DE TEMPO!';
  document.getElementById('res-summary').textContent = result.summary;
  document.getElementById('res-score').textContent = result.score.toLocaleString();
  document.getElementById('res-parts').textContent = result.partsDetached;
  document.getElementById('res-impacts').textContent = result.impacts;
  document.getElementById('res-best').textContent = updated.highScore.toLocaleString();
  els.resultsModal.classList.remove('hidden');
}

function enterReplayMode() {
  if (!replay || !replay.startPlayback()) {
    showToast('Sem frames suficientes para replay.');
    return;
  }
  gameState = 'replay';
  els.resultsModal.classList.add('hidden');
  els.pauseModal.classList.add('hidden');
  els.hud.classList.add('hidden');
  els.replayBar.classList.remove('hidden');
  cameraCtrl.setMode('cinematic');
}

async function exitToMenu() {
  audio.updateEngine(0, 0, false, 1, false);
  cleanupSession();
  els.hud.classList.add('hidden');
  els.pauseModal.classList.add('hidden');
  els.resultsModal.classList.add('hidden');
  els.replayBar.classList.add('hidden');
  await returnToMainMenu();
}

function togglePause() {
  if (gameState === 'playing') {
    gameState = 'paused';
    audio.updateEngine(0, 0, false, 1, false);
    els.pauseModal.classList.remove('hidden');
  } else if (gameState === 'paused') {
    gameState = 'playing';
    els.pauseModal.classList.add('hidden');
  }
}

function toggleSlowMo() {
  slowMo = !slowMo;
  els.slowmoBadge.classList.toggle('hidden', !slowMo);
}

// --- Orbit / Pinch Gestures for 3D Garage & 3D Map Selection ---
function bindPreviewGestures(surfaceEl) {
  surfaceEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input, .garage-drawer, .map-hud-bottom, .preview-top-bar')) return;
    previewPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  window.addEventListener('pointermove', (e) => {
    if (!previewPointers.has(e.pointerId)) return;
    const prev = previewPointers.get(e.pointerId);
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    previewPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (previewPointers.size === 1) {
      if (gameState === 'garage') {
        garageShowroom.orbit(dx, dy);
        document.getElementById('btn-garage-auto')?.classList.remove('active');
      } else if (gameState === 'maps') {
        mapPreview.orbit(dx, dy);
      }
    } else if (previewPointers.size === 2) {
      const pts = Array.from(previewPointers.values());
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist !== null) {
        const delta = (lastPinchDist - d) * 0.05;
        if (gameState === 'garage') garageShowroom.zoom(delta * 0.35);
        else if (gameState === 'maps') mapPreview.zoom(delta * 2.2);
      }
      lastPinchDist = d;
    }
  });
  const endPtr = (e) => {
    previewPointers.delete(e.pointerId);
    if (previewPointers.size < 2) lastPinchDist = null;
  };
  window.addEventListener('pointerup', endPtr);
  window.addEventListener('pointercancel', endPtr);

  surfaceEl.addEventListener('wheel', (e) => {
    if (gameState === 'garage') garageShowroom.zoom(e.deltaY * 0.005);
    else if (gameState === 'maps') mapPreview.zoom(e.deltaY * 0.03);
  }, { passive: true });
}

// --- Initialize ---
initRenderer();
preloadAllAssets('../../assets');
bindPreviewGestures(els.garageScreen);
bindPreviewGestures(els.mapsScreen);

controls = new CarsControls(canvas, saveData.keybinds, {
  onEject: () => gameState === 'playing' && session?.triggerDismount(1.0),
  onCamera: () => {
    const mode = cameraCtrl.cycleMode();
    els.hudCamera.textContent = mode.label;
  },
  onSlowMo: () => gameState === 'playing' && toggleSlowMo(),
  onReset: () => gameState === 'playing' && startMatch(),
  onPause: () => togglePause(),
  onOrbitDrag: (dx, dy) => gameState === 'playing' && cameraCtrl.addOrbitDelta(dx, dy),
});

// Menu buttons
document.getElementById('btn-start-play').addEventListener('click', () => {
  playUiTone('launch');
  startMatch();
});
document.getElementById('btn-open-garage').addEventListener('click', () => {
  playUiTone('click');
  openGarage();
});
document.getElementById('btn-open-maps').addEventListener('click', () => {
  playUiTone('click');
  openMapSelection();
});
document.getElementById('btn-open-settings').addEventListener('click', () => {
  playUiTone('click');
  gameState = 'settings';
  garageShowroom.leave();
  renderKeybindsSettings();
  showOnlyScreen(els.settingsScreen);
});
document.getElementById('btn-back-hub').addEventListener('click', () => {
  playUiTone('back');
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'felix:exit-game' }, '*');
  } else {
    window.location.href = '../../index.html';
  }
});

// Garage controls
document.getElementById('btn-close-garage').addEventListener('click', () => {
  playUiTone('back');
  returnToMainMenu();
});
document.getElementById('btn-toggle-drawer').addEventListener('click', () => {
  playUiTone('click');
  els.garageDrawer.classList.toggle('collapsed');
});
document.querySelectorAll('#garage-cam-bar button').forEach((btn) => {
  btn.addEventListener('click', () => {
    playUiTone('click');
    const p = btn.dataset.cam;
    if (p === 'auto') {
      const active = garageShowroom.toggleAutoRotate();
      btn.classList.toggle('active', active);
    } else {
      garageShowroom.setPreset(p);
      document.getElementById('btn-garage-auto')?.classList.remove('active');
    }
  });
});
document.getElementById('btn-garage-zoom-in').addEventListener('click', () => garageShowroom.zoom(-0.8));
document.getElementById('btn-garage-zoom-out').addEventListener('click', () => garageShowroom.zoom(0.8));

document.getElementById('range-turbo').addEventListener('input', (e) => {
  const lvl = Number(e.target.value);
  saveData = saveCarsData({ customization: { turboLevel: lvl } });
  document.getElementById('lbl-turbo').textContent = `Nível ${lvl}`;
  refreshGarageUI(false);
});
document.getElementById('range-susp').addEventListener('input', (e) => {
  const st = Number(e.target.value) / 100;
  saveData = saveCarsData({ customization: { suspensionStiffness: st } });
});

// Map Preview controls
document.getElementById('btn-close-maps').addEventListener('click', () => {
  playUiTone('back');
  returnToMainMenu();
});
document.getElementById('btn-map-play-now').addEventListener('click', () => {
  playUiTone('launch');
  startMatch();
});
document.querySelectorAll('#map-cam-bar button').forEach((btn) => {
  btn.addEventListener('click', () => {
    playUiTone('click');
    mapPreview.applyPreset(btn.dataset.preset, false);
  });
});
document.getElementById('btn-map-zoom-in').addEventListener('click', () => mapPreview.zoom(-8));
document.getElementById('btn-map-zoom-out').addEventListener('click', () => mapPreview.zoom(8));

document.getElementById('btn-close-settings').addEventListener('click', () => {
  playUiTone('back');
  returnToMainMenu();
});
document.getElementById('btn-settings-mobile-style')?.addEventListener('click', () => {
  playUiTone('click');
  const next = loadCarsSave().mobileControlStyle === 'buttons' ? 'wheel' : 'buttons';
  saveCarsData({ mobileControlStyle: next });
  updateMobileStyleUI();
});

// HUD Actions
els.btnSteerMode?.addEventListener('click', () => {
  playUiTone('click');
  const next = loadCarsSave().mobileControlStyle === 'buttons' ? 'wheel' : 'buttons';
  saveCarsData({ mobileControlStyle: next });
  updateMobileStyleUI();
});
document.getElementById('btn-eject').addEventListener('click', () => session?.triggerDismount(1.0));
document.getElementById('btn-camera').addEventListener('click', () => {
  const m = cameraCtrl.cycleMode();
  els.hudCamera.textContent = m.label;
});
document.getElementById('btn-slowmo').addEventListener('click', toggleSlowMo);
document.getElementById('btn-reset').addEventListener('click', () => startMatch());
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-spawn-prop').addEventListener('click', async () => {
  if (!mapBuilder || !vehicle) return;
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(vehicle.root.quaternion);
  const p = vehicle.root.position.clone().addScaledVector(fwd, 9);
  await mapBuilder._addBarrelStack(p.x, p.z, 3, getGraphicsProfile().shadows);
  showToast('Pilha de barris criada!');
});

// Pause & Results
document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-pause-replay').addEventListener('click', enterReplayMode);
document.getElementById('btn-pause-restart').addEventListener('click', () => startMatch());
document.getElementById('btn-pause-menu').addEventListener('click', exitToMenu);
document.getElementById('btn-res-replay').addEventListener('click', enterReplayMode);
document.getElementById('btn-res-retry').addEventListener('click', () => startMatch());
document.getElementById('btn-res-menu').addEventListener('click', exitToMenu);

// Replay Controls
let replayPaused = false;
document.getElementById('btn-replay-play').addEventListener('click', (e) => {
  replayPaused = !replayPaused;
  e.target.textContent = replayPaused ? 'Continuar' : 'Pausar';
});
document.getElementById('btn-replay-cam').addEventListener('click', () => cameraCtrl.cycleMode());
document.getElementById('btn-replay-exit').addEventListener('click', exitToMenu);
document.getElementById('replay-scrub').addEventListener('input', (e) => {
  replay?.scrub(Number(e.target.value) / 100, vehicle, dummy);
});

document.getElementById('btn-fs-game')?.addEventListener('click', () => {
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'felix:request-fullscreen' }, '*');
  } else {
    toggleAppFullscreen();
  }
});

bindViewportResize((w, h) => {
  if (renderer && threeCam) {
    renderer.setSize(w, h, false);
    threeCam.aspect = w / Math.max(1, h);
    threeCam.updateProjectionMatrix();
  }
});

window.onFelixBackPressed = () => {
  if (gameState === 'playing' || gameState === 'paused') {
    togglePause();
    return;
  }
  if (gameState === 'replay' || gameState === 'results') {
    exitToMenu();
    return;
  }
  if (gameState === 'garage' || gameState === 'maps' || gameState === 'settings') {
    returnToMainMenu();
    return;
  }
  window.parent?.postMessage({ type: 'felix:exit-game' }, '*');
};

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const gs = loadGlobalSettings();
  if (gs.showFps) {
    fpsAcc += rawDt;
    fpsFrames++;
    if (fpsAcc >= 0.5) {
      els.hudFps.textContent = `${Math.round(fpsFrames / fpsAcc)} FPS`;
      els.hudFps.classList.remove('hidden');
      fpsAcc = 0;
      fpsFrames = 0;
    }
  } else {
    els.hudFps.classList.add('hidden');
  }

  if (gameState === 'garage' || gameState === 'menu') {
    garageShowroom.update(rawDt);
    renderer.render(scene, threeCam);
  } else if (gameState === 'maps') {
    mapPreview.update(rawDt);
    renderer.render(scene, threeCam);
  } else if (gameState === 'playing' && physics && vehicle && dummy && session) {
    const timeScale = slowMo ? 0.25 : 1.0;
    const dt = rawDt * timeScale;
    const input = controls.getInput();

    vehicle.applyControls(dt, input);
    mapBuilder.update(dt, vehicle, threeCam);
    physics.step(dt);
    dummy.updateSeated(vehicle);
    destruction.update(dt, vehicle);
    session.update(dt);
    replay.recordFrame(vehicle, dummy);

    const ragTarget = dummy.dismounted ? dummy.getTargetPosition() : null;
    cameraCtrl.update(rawDt, vehicle.root, ragTarget, vehicle.speedKmh / 3.6);
    audio.updateEngine(vehicle.speedKmh, input.throttle, vehicle.isSkidding, timeScale, true);

    els.hudScore.textContent = Math.floor(scorer.score).toLocaleString();
    els.hudCombo.textContent = `x${scorer.combo.toFixed(1)}`;
    els.hudSpeed.textContent = `${Math.abs(Math.round(vehicle.speedKmh))} km/h`;
    els.hudTimer.textContent = session.mode.duration > 0 ? `${Math.ceil(session.timeLeft)}s` : 'LIVRE';

    if (session.mode.id === 'race' && mapBuilder.checkpoints.length > 0 && els.hudRaceCp && els.raceArrow) {
      const idx = Math.min(session.checkpointIndex, mapBuilder.checkpoints.length - 1);
      els.hudRaceCp.textContent = `${Math.min(session.checkpointIndex + 1, mapBuilder.checkpoints.length)}/${mapBuilder.checkpoints.length}`;
      const target = mapBuilder.checkpoints[idx]?.pos;
      if (target) {
        const vp = vehicle.root.position;
        const toTargetAngle = Math.atan2(target.x - vp.x, target.z - vp.z);
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(vehicle.root.quaternion);
        const carAngle = Math.atan2(fwd.x, fwd.z);
        const relDeg = THREE.MathUtils.radToDeg(carAngle - toTargetAngle);
        els.raceArrow.style.transform = `rotate(${relDeg.toFixed(0)}deg)`;
      }
    }

    renderer.render(scene, threeCam);
  } else if (gameState === 'replay' && vehicle && dummy) {
    if (!replayPaused) {
      const info = replay.stepPlayback(vehicle, dummy, slowMo ? 0.35 : 0.85);
      if (info) {
        document.getElementById('replay-scrub').value = Math.round((info.index / Math.max(1, info.total - 1)) * 100);
      }
    }
    cameraCtrl.update(rawDt, vehicle.root, dummy.dismounted ? dummy.getTargetPosition() : null, 0);
    renderer.render(scene, threeCam);
  } else if (vehicle && (gameState === 'paused' || gameState === 'results')) {
    renderer.render(scene, threeCam);
  }
}

returnToMainMenu();
requestAnimationFrame(animate);
window.parent?.postMessage({ type: 'felix:ready' }, '*');
