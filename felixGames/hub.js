import * as THREE from './lib/three.module.js';
import {
  loadGlobalSettings,
  saveGlobalSettings,
  getGraphicsProfile,
} from './shared/settings.js';
import { Storage } from './shared/storage.js';
import {
  NativeBridge,
  isFullscreenSupported,
  isCurrentlyFullscreen,
  toggleAppFullscreen,
  requestAppFullscreen,
  showToast,
  bindViewportResize,
} from './shared/ui.js';
import { unlockAudioOnGesture, playUiTone } from './shared/audio.js';

unlockAudioOnGesture();

const I18N = {
  pt: {
    hubTag: 'PLATAFORMA 3D MULTIPLATAFORMA',
    fullscreen: 'Tela Cheia',
    fullscreenActive: 'Em Tela Cheia',
    immersiveActive: 'Imersivo Ativo',
    settings: 'Configurações',
    about: 'Sobre',
    exit: 'Sair',
    selectGame: 'SELECIONE SUA EXPERIÊNCIA 3D',
    carsDesc:
      'Simulação arcade de colisões 3D com física real, 8 veículos, 4 arenas, 5 modos de jogo, destruição de peças e boneco ragdoll articulado.',
    coldDesc:
      'Desperte no Complexo Subterrâneo Érebo-9 vigiado pela IA ARIA-9. Explore setores escuros, decifre terminais, resolva puzzles e sobreviva à verdade.',
    play: 'JOGAR',
    settingsTitle: 'Configurações Globais',
    graphicsLabel: 'Qualidade Gráfica',
    graphicsHint: 'Ajuste pixel ratio, sombras e partículas (Médio otimizado para Moto G06).',
    langLabel: 'Idioma / Language',
    masterVol: 'Volume Geral',
    sfxVol: 'Efeitos Sonoros (SFX)',
    musicVol: 'Música / Ambiente',
    fpsLabel: 'Mostrar Contador de FPS',
    hapticsLabel: 'Vibração / Haptics',
    resetSaves: 'Apagar Todos os Salvamentos',
    resetHint: 'Remove recordes, garagem e progresso do COLD TRACE.',
    resetBtn: 'Resetar',
    aboutTitle: 'Sobre o felixGames',
  },
  en: {
    hubTag: 'CROSS-PLATFORM 3D GAMING HUB',
    fullscreen: 'Fullscreen',
    fullscreenActive: 'Fullscreen On',
    immersiveActive: 'Immersive Active',
    settings: 'Settings',
    about: 'About',
    exit: 'Exit',
    selectGame: 'CHOOSE YOUR 3D EXPERIENCE',
    carsDesc:
      'Arcade 3D crash physics simulation with real rigid-body dynamics, 8 vehicles, 4 arenas, 5 game modes, detachable parts, and articulated ragdoll dummy.',
    coldDesc:
      'Awake inside Underground Facility Erebus-9 watched by AI ARIA-9. Explore dark sectors, decode terminals, solve puzzles, and survive the truth.',
    play: 'PLAY',
    settingsTitle: 'Global Settings',
    graphicsLabel: 'Graphics Quality',
    graphicsHint: 'Controls pixel ratio, shadows, and particles (Medium tuned for Moto G06).',
    langLabel: 'Language / Idioma',
    masterVol: 'Master Volume',
    sfxVol: 'Sound Effects (SFX)',
    musicVol: 'Music / Ambience',
    fpsLabel: 'Show FPS Counter',
    hapticsLabel: 'Vibration / Haptics',
    resetSaves: 'Clear All Save Data',
    resetHint: 'Deletes high scores, garage unlocks, and COLD TRACE progress.',
    resetBtn: 'Reset',
    aboutTitle: 'About felixGames',
  },
};

const els = {
  hubShell: document.getElementById('hub-shell'),
  btnFullscreen: document.getElementById('btn-fullscreen'),
  fsLabel: document.getElementById('fs-label'),
  btnSettings: document.getElementById('btn-settings'),
  btnAbout: document.getElementById('btn-about'),
  btnExit: document.getElementById('btn-exit'),
  modalSettings: document.getElementById('modal-settings'),
  closeSettings: document.getElementById('close-settings'),
  modalAbout: document.getElementById('modal-about'),
  closeAbout: document.getElementById('close-about'),
  loadingOverlay: document.getElementById('loading-overlay'),
  loadingTitle: document.getElementById('loading-title'),
  loadingSubtitle: document.getElementById('loading-subtitle'),
  loadingBar: document.getElementById('loading-bar'),
  gameViewport: document.getElementById('game-viewport'),
  gameFrame: document.getElementById('game-frame'),
  statCars: document.getElementById('stat-cars'),
  statCold: document.getElementById('stat-cold'),
  platformBadge: document.getElementById('platform-badge'),
  graphicsSummary: document.getElementById('graphics-summary'),
};

let activeGame = null;
let previewsPaused = false;

// --- 3D Hub Background & Card Previews (Real Three.js WebGL) ---
const bgCanvas = document.getElementById('hub-bg-canvas');
const carsCanvas = document.getElementById('preview-cars');
const coldCanvas = document.getElementById('preview-cold');

let bgRenderer, bgScene, bgCamera, bgShards = [];
let carsRenderer, carsScene, carsCam, carsGroup;
let coldRenderer, coldScene, coldCam, coldGroup;

function initHub3D() {
  const profile = getGraphicsProfile();
  try {
    // 1. Background subtle cyber-kinetic scene
    bgRenderer = new THREE.WebGLRenderer({ canvas: bgCanvas, alpha: true, antialias: profile.antialias });
    bgRenderer.setPixelRatio(Math.min(profile.pixelRatio, 1.25));
    bgRenderer.setSize(window.innerWidth, window.innerHeight, false);

    bgScene = new THREE.Scene();
    bgCamera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 80);
    bgCamera.position.set(0, 0, 16);

    const amb = new THREE.AmbientLight(0x334155, 1.4);
    const l1 = new THREE.PointLight(0xff5a1f, 18, 32);
    l1.position.set(-7, 4, 8);
    const l2 = new THREE.PointLight(0x00e5ff, 18, 32);
    l2.position.set(7, -4, 8);
    bgScene.add(amb, l1, l2);

    const shardGeo = new THREE.OctahedronGeometry(0.6, 0);
    const matA = new THREE.MeshStandardMaterial({ color: 0xff5a1f, metalness: 0.7, roughness: 0.25, wireframe: true });
    const matB = new THREE.MeshStandardMaterial({ color: 0x00e5ff, metalness: 0.7, roughness: 0.25, wireframe: true });
    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Mesh(shardGeo, i % 2 === 0 ? matA : matB);
      mesh.position.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8);
      mesh.scale.setScalar(0.5 + Math.random() * 1.1);
      mesh.userData = { speed: 0.2 + Math.random() * 0.5, phase: Math.random() * 6.28 };
      bgScene.add(mesh);
      bgShards.push(mesh);
    }

    // 2. Cars Card 3D Preview (stylized 3D car + ramp)
    carsRenderer = new THREE.WebGLRenderer({ canvas: carsCanvas, alpha: false, antialias: profile.antialias });
    carsRenderer.setPixelRatio(Math.min(profile.pixelRatio, 1.25));
    carsRenderer.setClearColor(0x130d10);
    carsScene = new THREE.Scene();
    carsScene.fog = new THREE.Fog(0x130d10, 6, 18);
    carsCam = new THREE.PerspectiveCamera(42, 2, 0.1, 40);
    carsCam.position.set(4.2, 2.3, 4.8);
    carsCam.lookAt(0, 0.5, 0);

    carsScene.add(new THREE.AmbientLight(0xffd7c4, 0.8));
    const cDir = new THREE.DirectionalLight(0xff7a3d, 2.2);
    cDir.position.set(4, 6, 3);
    carsScene.add(cDir);

    carsGroup = new THREE.Group();
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.55, 1.15),
      new THREE.MeshStandardMaterial({ color: 0xff5a1f, metalness: 0.5, roughness: 0.3 })
    );
    chassis.position.y = 0.45;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.42, 0.98),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.15 })
    );
    cabin.position.set(-0.15, 0.9, 0);
    carsGroup.add(chassis, cabin);
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14);
    wheelGeo.rotateX(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    [[-0.7, 0.28, 0.62], [0.7, 0.28, 0.62], [-0.7, 0.28, -0.62], [0.7, 0.28, -0.62]].forEach(([x, y, z]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(x, y, z);
      carsGroup.add(w);
    });
    const gridCars = new THREE.GridHelper(16, 16, 0xff5a1f, 0x331810);
    carsScene.add(gridCars, carsGroup);

    // 3. COLD TRACE 3D Preview (eerie corridor + rotating AI core)
    coldRenderer = new THREE.WebGLRenderer({ canvas: coldCanvas, alpha: false, antialias: profile.antialias });
    coldRenderer.setPixelRatio(Math.min(profile.pixelRatio, 1.25));
    coldRenderer.setClearColor(0x050b14);
    coldScene = new THREE.Scene();
    coldScene.fog = new THREE.FogExp2(0x050b14, 0.14);
    coldCam = new THREE.PerspectiveCamera(45, 2, 0.1, 40);
    coldCam.position.set(0, 1.4, 4.4);
    coldCam.lookAt(0, 1.1, 0);

    coldScene.add(new THREE.AmbientLight(0x164e63, 0.9));
    const coreLight = new THREE.PointLight(0x00e5ff, 8, 12);
    coreLight.position.set(0, 1.2, 0.5);
    const redAlarm = new THREE.PointLight(0xff2a3c, 5, 10);
    redAlarm.position.set(-2.2, 2.3, -2);
    coldScene.add(coreLight, redAlarm);

    coldGroup = new THREE.Group();
    const coreEye = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.65, 1),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x007799, wireframe: true })
    );
    const coreInner = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff2a4b })
    );
    coldGroup.position.set(0, 1.2, 0);
    coldGroup.add(coreEye, coreInner);
    const gridCold = new THREE.GridHelper(16, 16, 0x00e5ff, 0x0c2438);
    coldScene.add(gridCold, coldGroup);
  } catch (e) {
    console.warn('Hub 3D preview fallback:', e);
  }
}

function resizeHub3D() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (bgRenderer && bgCamera) {
    bgRenderer.setSize(w, h, false);
    bgCamera.aspect = w / Math.max(1, h);
    bgCamera.updateProjectionMatrix();
  }
  const syncCard = (canvas, renderer, cam) => {
    if (!canvas || !renderer || !cam) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 10 && rect.height > 10) {
      renderer.setSize(rect.width, rect.height, false);
      cam.aspect = rect.width / rect.height;
      cam.updateProjectionMatrix();
    }
  };
  syncCard(carsCanvas, carsRenderer, carsCam);
  syncCard(coldCanvas, coldRenderer, coldCam);
}

let lastTime = performance.now();
function animateHub(now) {
  requestAnimationFrame(animateHub);
  if (previewsPaused) return;
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const t = now * 0.001;

  if (bgRenderer && bgScene && bgCamera) {
    bgShards.forEach((s) => {
      s.rotation.x += dt * s.userData.speed;
      s.rotation.y += dt * s.userData.speed * 0.8;
      s.position.y += Math.sin(t + s.userData.phase) * 0.003;
    });
    bgRenderer.render(bgScene, bgCamera);
  }
  if (carsRenderer && carsScene && carsCam && carsGroup) {
    carsGroup.rotation.y = t * 0.65;
    carsGroup.position.y = Math.sin(t * 2.4) * 0.08;
    carsRenderer.render(carsScene, carsCam);
  }
  if (coldRenderer && coldScene && coldCam && coldGroup) {
    coldGroup.rotation.y = -t * 0.7;
    coldGroup.rotation.z = Math.sin(t * 0.8) * 0.15;
    coldRenderer.render(coldScene, coldCam);
  }
}

// --- UI, Localization, Stats ---
function applyLocalization() {
  const s = loadGlobalSettings();
  const dict = I18N[s.language] || I18N.pt;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  const gNames = { low: s.language === 'en' ? 'Low' : 'Baixo', medium: s.language === 'en' ? 'Medium' : 'Médio', high: s.language === 'en' ? 'High' : 'Alto' };
  els.graphicsSummary.textContent = `${s.language === 'en' ? 'Graphics' : 'Gráficos'}: ${gNames[s.graphics] || gNames.medium}`;
  updateFullscreenButton();
  refreshStats();
}

function refreshStats() {
  const s = loadGlobalSettings();
  const carsSave = Storage.get('cars_save', { highScore: 0 });
  const coldSave = Storage.get('cold_save', null);
  const hs = carsSave?.highScore || 0;
  els.statCars.textContent = s.language === 'en' ? `Best: ${hs.toLocaleString()} pts` : `Recorde: ${hs.toLocaleString()} pts`;

  if (coldSave && coldSave.chapter) {
    els.statCold.textContent = s.language === 'en'
      ? `Sector ${coldSave.chapter} • Saved`
      : `Setor ${coldSave.chapter} • Salvo`;
  } else {
    els.statCold.textContent = s.language === 'en' ? 'New Investigation' : 'Nova Investigação';
  }
}

function updateFullscreenButton() {
  const s = loadGlobalSettings();
  const dict = I18N[s.language] || I18N.pt;
  const isNative = NativeBridge.isAndroidApp();
  const active = isCurrentlyFullscreen();

  if (isNative) {
    els.fsLabel.textContent = dict.immersiveActive;
    els.btnFullscreen.classList.add('active-fs');
  } else if (active) {
    els.fsLabel.textContent = dict.fullscreenActive;
    els.btnFullscreen.classList.add('active-fs');
  } else {
    els.fsLabel.textContent = dict.fullscreen;
    els.btnFullscreen.classList.remove('active-fs');
  }

  const deviceInfo = isNative
    ? 'Android APK • Modo Imersivo Total'
    : isFullscreenSupported()
      ? 'WebGL 3D • Fullscreen API Suportada'
      : 'WebGL 3D • Layout Adaptativo';
  els.platformBadge.textContent = deviceInfo;
}

function syncSettingsUI() {
  const s = loadGlobalSettings();
  document.querySelectorAll('#seg-graphics button').forEach((b) => {
    b.classList.toggle('active', b.dataset.val === s.graphics);
  });
  document.querySelectorAll('#seg-language button').forEach((b) => {
    b.classList.toggle('active', b.dataset.val === s.language);
  });
  document.getElementById('range-master').value = Math.round(s.masterVolume * 100);
  document.getElementById('range-sfx').value = Math.round(s.sfxVolume * 100);
  document.getElementById('range-music').value = Math.round(s.musicVolume * 100);
  document.getElementById('chk-fps').checked = !!s.showFps;
  document.getElementById('chk-haptics').checked = !!s.haptics;
}

// --- Game Launch & Exit ---
async function launchGame(gameId) {
  playUiTone('launch');
  if (!isCurrentlyFullscreen() && isFullscreenSupported()) {
    await requestAppFullscreen();
  }
  NativeBridge.enterImmersive();
  NativeBridge.setOrientation('landscape');

  activeGame = gameId;
  previewsPaused = true;

  els.loadingTitle.textContent = gameId === 'dismounting-cars' ? 'DISMOUNTING CARS' : 'COLD TRACE';
  els.loadingSubtitle.textContent =
    gameId === 'dismounting-cars'
      ? 'Inicializando física Rapier 3D e garagem...'
      : 'Conectando ao Complexo Érebo-9 / ARIA-9...';
  els.loadingBar.style.width = '28%';
  els.loadingOverlay.classList.remove('hidden');

  setTimeout(() => {
    els.loadingBar.style.width = '68%';
    els.gameViewport.classList.remove('hidden');
    els.gameFrame.src = `games/${gameId}/index.html`;
  }, 140);
}

function exitActiveGame() {
  playUiTone('back');
  activeGame = null;
  previewsPaused = false;
  els.gameFrame.src = 'about:blank';
  els.gameViewport.classList.add('hidden');
  els.loadingOverlay.classList.add('hidden');
  NativeBridge.setOrientation('auto');
  NativeBridge.enterImmersive();
  refreshStats();
  resizeHub3D();
}

// --- Event Listeners ---
document.getElementById('play-cars').addEventListener('click', () => launchGame('dismounting-cars'));
document.getElementById('play-cold').addEventListener('click', () => launchGame('cold-trace'));

els.btnFullscreen.addEventListener('click', async () => {
  playUiTone('click');
  const res = await toggleAppFullscreen();
  updateFullscreenButton();
  if (!res.ok && res.message) {
    showToast(res.message, 3600);
  }
});

els.btnSettings.addEventListener('click', () => {
  playUiTone('click');
  syncSettingsUI();
  els.modalSettings.classList.remove('hidden');
});

els.closeSettings.addEventListener('click', () => {
  playUiTone('back');
  els.modalSettings.classList.add('hidden');
});

els.btnAbout.addEventListener('click', () => {
  playUiTone('click');
  els.modalAbout.classList.remove('hidden');
});

els.closeAbout.addEventListener('click', () => {
  playUiTone('back');
  els.modalAbout.classList.add('hidden');
});

if (NativeBridge.canExitApp()) {
  els.btnExit.classList.remove('hidden');
  els.btnExit.addEventListener('click', () => {
    playUiTone('back');
    NativeBridge.exitApp();
  });
}

document.querySelectorAll('#seg-graphics button').forEach((btn) => {
  btn.addEventListener('click', () => {
    playUiTone('click');
    saveGlobalSettings({ graphics: btn.dataset.val });
    syncSettingsUI();
    applyLocalization();
    showToast('Qualidade gráfica atualizada.');
  });
});

document.querySelectorAll('#seg-language button').forEach((btn) => {
  btn.addEventListener('click', () => {
    playUiTone('click');
    saveGlobalSettings({ language: btn.dataset.val });
    syncSettingsUI();
    applyLocalization();
  });
});

document.getElementById('range-master').addEventListener('input', (e) => {
  saveGlobalSettings({ masterVolume: Number(e.target.value) / 100 });
});
document.getElementById('range-sfx').addEventListener('input', (e) => {
  saveGlobalSettings({ sfxVolume: Number(e.target.value) / 100 });
});
document.getElementById('range-music').addEventListener('input', (e) => {
  saveGlobalSettings({ musicVolume: Number(e.target.value) / 100 });
});
document.getElementById('chk-fps').addEventListener('change', (e) => {
  saveGlobalSettings({ showFps: e.target.checked });
});
document.getElementById('chk-haptics').addEventListener('change', (e) => {
  saveGlobalSettings({ haptics: e.target.checked });
});

document.getElementById('btn-clear-saves').addEventListener('click', () => {
  playUiTone('back');
  Storage.remove('cars_save');
  Storage.remove('cold_save');
  refreshStats();
  showToast('Salvamentos apagados com sucesso.');
});

// Messages from game iframes
window.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'felix:ready') {
    els.loadingBar.style.width = '100%';
    setTimeout(() => {
      els.loadingOverlay.classList.add('hidden');
      els.gameFrame.focus();
    }, 180);
  } else if (data.type === 'felix:exit-game') {
    exitActiveGame();
  } else if (data.type === 'felix:request-fullscreen') {
    toggleAppFullscreen().then((res) => {
      updateFullscreenButton();
      if (!res.ok && res.message) showToast(res.message);
    });
  } else if (data.type === 'felix:settings-updated') {
    applyLocalization();
  }
});

// Android Back Button Handler
window.onFelixBackPressed = () => {
  if (activeGame && els.gameFrame.contentWindow) {
    try {
      if (typeof els.gameFrame.contentWindow.onFelixBackPressed === 'function') {
        els.gameFrame.contentWindow.onFelixBackPressed();
        return 'handled';
      }
    } catch {}
    exitActiveGame();
    return 'handled';
  }
  if (!els.modalSettings.classList.contains('hidden')) {
    els.modalSettings.classList.add('hidden');
    return 'handled';
  }
  if (!els.modalAbout.classList.contains('hidden')) {
    els.modalAbout.classList.add('hidden');
    return 'handled';
  }
  return 'exit';
};

document.addEventListener('fullscreenchange', updateFullscreenButton);
document.addEventListener('webkitfullscreenchange', updateFullscreenButton);

bindViewportResize(() => resizeHub3D());
initHub3D();
resizeHub3D();
applyLocalization();
requestAnimationFrame(animateHub);
