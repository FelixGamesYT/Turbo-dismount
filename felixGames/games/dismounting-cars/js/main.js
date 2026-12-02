import * as THREE from '../../../lib/three.module.js';
import { getGraphicsProfile, loadGlobalSettings } from '../../../shared/settings.js';
import { NativeBridge, bindViewportResize, showToast, toggleAppFullscreen } from '../../../shared/ui.js';
import { unlockAudioOnGesture, playUiTone } from '../../../shared/audio.js';

import { ensureRapier, PhysicsWorld } from './physics.js';
import { VEHICLE_CATALOG, getVehicleSpec, VehicleRig } from './vehicles.js';
import { CrashDummy } from './characters.js';
import { DestructionSystem } from './destruction.js';
import { MAP_CATALOG, MapBuilder } from './maps.js';
import { CameraController } from './cameras.js';
import { ScoreManager } from './scoring.js';
import { ReplayRecorder } from './replay.js';
import { CarsControls } from './controls.js';
import { CarsAudio } from './audio.js';
import { GAME_MODES, GameplaySession } from './gameplay.js';
import { loadCarsSave, saveCarsData, recordModeScore, DEFAULT_KEYBINDS } from './save.js';

unlockAudioOnGesture();

const canvas = document.getElementById('game-canvas');
const els = {
  menuScreen: document.getElementById('cars-menu'),
  garageScreen: document.getElementById('cars-garage'),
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
  btnSandboxSpawn: document.getElementById('btn-spawn-prop'),
  slowmoBadge: document.getElementById('slowmo-badge'),
};

let saveData = loadCarsSave();
let renderer, scene, threeCam;
let physics, mapBuilder, vehicle, dummy, destruction, cameraCtrl, scorer, replay, controls, session;
const audio = new CarsAudio();

let gameState = 'menu'; // 'menu' | 'playing' | 'paused' | 'replay' | 'results'
let slowMo = false;
let animId = null;
let lastTime = performance.now();
let fpsAcc = 0;
let fpsFrames = 0;

function initRenderer() {
  const profile = getGraphicsProfile();
  renderer = new THREE.WebGLRenderer({ canvas, antialias: profile.antialias, powerPreference: 'high-performance' });
  renderer.setPixelRatio(profile.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = profile.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  threeCam = new THREE.PerspectiveCamera(62, window.innerWidth / Math.max(1, window.innerHeight), 0.2, profile.drawDistance);
  cameraCtrl = new CameraController(threeCam);
}

function showOnlyScreen(screenEl) {
  [els.menuScreen, els.garageScreen, els.mapsScreen, els.settingsScreen].forEach((el) => {
    el.classList.toggle('hidden', el !== screenEl);
  });
}

function updateMenuSummary() {
  saveData = loadCarsSave();
  const v = getVehicleSpec(saveData.selectedVehicle);
  const m = MAP_CATALOG.find((x) => x.id === saveData.selectedMap) || MAP_CATALOG[0];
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

function renderGarage() {
  saveData = loadCarsSave();
  const grid = document.getElementById('garage-grid');
  grid.innerHTML = '';
  VEHICLE_CATALOG.forEach((v) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'select-card' + (v.id === saveData.selectedVehicle ? ' active' : '');
    card.innerHTML = `
      <div class="swatch" style="background:${v.defaultColor}"></div>
      <div>
        <strong>${v.name}</strong>
        <small>${v.desc}</small>
        <div class="mini-stats">Vel: ${v.maxSpeed * 3} km/h • Massa: ${v.mass} kg</div>
      </div>
    `;
    card.addEventListener('click', () => {
      playUiTone('click');
      saveData = saveCarsData({ selectedVehicle: v.id, customization: { color: v.defaultColor } });
      renderGarage();
      updateMenuSummary();
    });
    grid.appendChild(card);
  });

  // Paint swatches
  const colors = ['#ff5a1f', '#38bdf8', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#f8fafc', '#1e293b'];
  const swatchRow = document.getElementById('paint-swatches');
  swatchRow.innerHTML = '';
  colors.forEach((hex) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'color-dot' + (saveData.customization.color === hex ? ' active' : '');
    b.style.background = hex;
    b.addEventListener('click', () => {
      playUiTone('click');
      saveData = saveCarsData({ customization: { color: hex } });
      renderGarage();
    });
    swatchRow.appendChild(b);
  });

  document.getElementById('range-turbo').value = saveData.customization.turboLevel || 1;
  document.getElementById('lbl-turbo').textContent = `Nível ${saveData.customization.turboLevel || 1}`;
  document.getElementById('range-susp').value = Math.round((saveData.customization.suspensionStiffness || 1) * 100);
}

function renderMaps() {
  saveData = loadCarsSave();
  const grid = document.getElementById('maps-grid');
  grid.innerHTML = '';
  MAP_CATALOG.forEach((m) => {
    const rec = saveData.records[`${m.id}_${saveData.selectedMode}`] || 0;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'select-card' + (m.id === saveData.selectedMap ? ' active' : '');
    card.innerHTML = `
      <div class="swatch" style="background:#${m.accentColor.toString(16).padStart(6, '0')}"></div>
      <div>
        <strong>${m.name}</strong>
        <small>${m.desc}</small>
        <div class="mini-stats">Recorde neste modo: ${rec.toLocaleString()} pts</div>
      </div>
    `;
    card.addEventListener('click', () => {
      playUiTone('click');
      saveData = saveCarsData({ selectedMap: m.id });
      renderMaps();
      updateMenuSummary();
    });
    grid.appendChild(card);
  });
}

function renderKeybindsSettings() {
  saveData = loadCarsSave();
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

async function startMatch() {
  await ensureRapier();
  cleanupSession();

  saveData = loadCarsSave();
  const profile = getGraphicsProfile();
  renderer.setPixelRatio(profile.pixelRatio);
  renderer.shadowMap.enabled = profile.shadows;

  physics = new PhysicsWorld();
  mapBuilder = new MapBuilder(scene, physics);
  mapBuilder.build(saveData.selectedMap, profile.shadows);

  const spec = getVehicleSpec(saveData.selectedVehicle);
  vehicle = new VehicleRig(scene, physics, spec, saveData.customization, { x: 0, y: 1.8, z: -4 }, 0);
  dummy = new CrashDummy(scene, physics);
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

  // Wire Rapier collision events for high-energy crashes
  physics.onCollision = (_h1, _h2, m1, m2) => {
    if (!m1 || !m2) return;
    const involvesVehicle = m1.tag === 'vehicle' || m2.tag === 'vehicle';
    const other = m1.tag === 'vehicle' ? m2 : m1;
    if (involvesVehicle && other.tag !== 'ground') {
      const spd = Math.abs(vehicle.speedKmh) / 3.6;
      if (spd > 6.5) {
        const hitPos = vehicle.root.position.clone().add(new THREE.Vector3(0, 0.7, 0));
        session?.handleImpact(Math.min(1.1, spd / 22), hitPos);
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
  els.hudCamera.textContent = cameraCtrl.currentMode.label;

  showOnlyScreen(null);
  els.pauseModal.classList.add('hidden');
  els.resultsModal.classList.add('hidden');
  els.replayBar.classList.add('hidden');
  els.hud.classList.remove('hidden');
  gameState = 'playing';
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

function exitToMenu() {
  gameState = 'menu';
  audio.updateEngine(0, 0, false, 1, false);
  cleanupSession();
  els.hud.classList.add('hidden');
  els.pauseModal.classList.add('hidden');
  els.resultsModal.classList.add('hidden');
  els.replayBar.classList.add('hidden');
  showOnlyScreen(els.menuScreen);
  updateMenuSummary();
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

// --- Initialize Controls & UI Events ---
initRenderer();

controls = new CarsControls(canvas, saveData.keybinds, {
  onEject: () => gameState === 'playing' && session?.triggerDismount(1.0),
  onCamera: () => {
    const mode = cameraCtrl.cycleMode();
    els.hudCamera.textContent = mode.label;
  },
  onSlowMo: () => gameState === 'playing' && toggleSlowMo(),
  onReset: () => gameState === 'playing' && startMatch(),
  onPause: () => togglePause(),
  onOrbitDrag: (dx, dy) => cameraCtrl.addOrbitDelta(dx, dy),
});

// Menu navigation buttons
document.getElementById('btn-start-play').addEventListener('click', () => {
  playUiTone('launch');
  startMatch();
});
document.getElementById('btn-open-garage').addEventListener('click', () => {
  playUiTone('click');
  renderGarage();
  showOnlyScreen(els.garageScreen);
});
document.getElementById('btn-open-maps').addEventListener('click', () => {
  playUiTone('click');
  renderMaps();
  showOnlyScreen(els.mapsScreen);
});
document.getElementById('btn-open-settings').addEventListener('click', () => {
  playUiTone('click');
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

document.getElementById('btn-close-garage').addEventListener('click', () => {
  playUiTone('back');
  showOnlyScreen(els.menuScreen);
});
document.getElementById('btn-close-maps').addEventListener('click', () => {
  playUiTone('back');
  showOnlyScreen(els.menuScreen);
});
document.getElementById('btn-close-settings').addEventListener('click', () => {
  playUiTone('back');
  showOnlyScreen(els.menuScreen);
});

document.getElementById('range-turbo').addEventListener('input', (e) => {
  const lvl = Number(e.target.value);
  saveData = saveCarsData({ customization: { turboLevel: lvl } });
  document.getElementById('lbl-turbo').textContent = `Nível ${lvl}`;
});
document.getElementById('range-susp').addEventListener('input', (e) => {
  const st = Number(e.target.value) / 100;
  saveData = saveCarsData({ customization: { suspensionStiffness: st } });
});

// HUD Action Buttons
document.getElementById('btn-eject').addEventListener('click', () => session?.triggerDismount(1.0));
document.getElementById('btn-camera').addEventListener('click', () => {
  const m = cameraCtrl.cycleMode();
  els.hudCamera.textContent = m.label;
});
document.getElementById('btn-slowmo').addEventListener('click', toggleSlowMo);
document.getElementById('btn-reset').addEventListener('click', () => startMatch());
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-spawn-prop').addEventListener('click', () => {
  if (!mapBuilder || !vehicle) return;
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(vehicle.root.quaternion);
  const p = vehicle.root.position.clone().addScaledVector(fwd, 9);
  mapBuilder._addBarrelStack(p.x, p.z, 3, 0xf97316);
  showToast('Pilha de barris criada!');
});

// Pause & Results Actions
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

// Resize handling
bindViewportResize((w, h) => {
  if (renderer && threeCam) {
    renderer.setSize(w, h, false);
    threeCam.aspect = w / Math.max(1, h);
    threeCam.updateProjectionMatrix();
  }
});

// Back button integration from Android / Hub
window.onFelixBackPressed = () => {
  if (gameState === 'playing' || gameState === 'paused') {
    togglePause();
    return;
  }
  if (gameState === 'replay' || gameState === 'results') {
    exitToMenu();
    return;
  }
  if (!els.garageScreen.classList.contains('hidden') || !els.mapsScreen.classList.contains('hidden') || !els.settingsScreen.classList.contains('hidden')) {
    showOnlyScreen(els.menuScreen);
    return;
  }
  window.parent?.postMessage({ type: 'felix:exit-game' }, '*');
};

// Main Loop
function animate(now) {
  animId = requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // FPS display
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

  if (gameState === 'playing' && physics && vehicle && dummy && session) {
    const timeScale = slowMo ? 0.25 : 1.0;
    const dt = rawDt * timeScale;
    const input = controls.getInput();

    vehicle.applyControls(dt, input, timeScale);
    mapBuilder.update(dt, vehicle);
    physics.step(dt);
    dummy.updateSeated(vehicle);
    destruction.update(dt, vehicle);
    session.update(dt);
    replay.recordFrame(vehicle, dummy);

    const ragTarget = dummy.dismounted ? dummy.getTargetPosition() : null;
    cameraCtrl.update(rawDt, vehicle.root, ragTarget, vehicle.speedKmh / 3.6);
    audio.updateEngine(vehicle.speedKmh, input.throttle, vehicle.isSkidding, timeScale, true);

    // Update HUD
    els.hudScore.textContent = Math.floor(scorer.score).toLocaleString();
    els.hudCombo.textContent = `x${scorer.combo.toFixed(1)}`;
    els.hudSpeed.textContent = `${Math.abs(Math.round(vehicle.speedKmh))} km/h`;
    els.hudTimer.textContent = session.mode.duration > 0 ? `${Math.ceil(session.timeLeft)}s` : 'LIVRE';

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

updateMenuSummary();
showOnlyScreen(els.menuScreen);
requestAnimationFrame(animate);
window.parent?.postMessage({ type: 'felix:ready' }, '*');
