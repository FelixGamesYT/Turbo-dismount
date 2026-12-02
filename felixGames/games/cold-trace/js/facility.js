import * as THREE from '../../../lib/three.module.js';

function createPanelTexture(baseHex, lineHex, stripe = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.stroke();
  if (stripe) {
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 108, 128, 10);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export class FacilityBuilder {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.colliders = [];     // { minX, maxX, minZ, maxZ, active: true, id }
    this.doors = new Map();  // doorId -> { mesh, collider, open: false, openY, closedY }
    this.interactables = []; // { id, type, mesh, pos, radius, labelPt, labelEn, active: true }
    this.cameras = [];       // security camera heads tracking player
    this.lights = [];
    this.alarmLights = [];
    this.coreGroup = null;
    this.dustPoints = null;
  }

  build(flags, maxParticles = 100) {
    const wallTex = createPanelTexture('#1e293b', '#0f172a', true);
    const floorTex = createPanelTexture('#111827', '#1e293b', false);
    floorTex.repeat.set(16, 16);

    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.28 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.6 });
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82, metalness: 0.15 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.3, roughness: 0.1 });

    // Main Floor & Ceiling spanning entire facility
    const floor = new THREE.Mesh(new THREE.BoxGeometry(40, 0.4, 62), floorMat);
    floor.position.set(0, -0.2, 20);
    floor.receiveShadow = true;
    this.root.add(floor);

    const ceil = new THREE.Mesh(new THREE.BoxGeometry(40, 0.4, 62), ceilMat);
    ceil.position.set(0, 3.8, 20);
    this.root.add(ceil);

    // Helper to place solid wall + collider
    const wall = (x, z, w, d, h = 3.6, mat = wallMat, solid = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, h * 0.5, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.root.add(m);
      if (solid) {
        this.colliders.push({
          minX: x - w * 0.5,
          maxX: x + w * 0.5,
          minZ: z - d * 0.5,
          maxZ: z + d * 0.5,
          active: true,
        });
      }
      return m;
    };

    const addDoor = (id, x, z, rotY = 0, isOpen = false, color = 0x0ea5e9) => {
      const w = 2.4;
      const d = 0.3;
      const h = 3.2;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(rotY === 0 ? w : d, h, rotY === 0 ? d : w),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 })
      );
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(rotY === 0 ? w * 0.85 : d + 0.04, 0.14, rotY === 0 ? d + 0.04 : w * 0.85),
        new THREE.MeshBasicMaterial({ color: isOpen ? 0x22c55e : color })
      );
      stripe.position.y = 0.2;
      mesh.add(stripe);

      const closedY = h * 0.5;
      const openY = h * 1.45;
      mesh.position.set(x, isOpen ? openY : closedY, z);
      this.root.add(mesh);

      const hw = (rotY === 0 ? w : d) * 0.5;
      const hd = (rotY === 0 ? d : w) * 0.5;
      const col = { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, active: !isOpen };
      this.colliders.push(col);
      this.doors.set(id, { mesh, stripe, collider: col, open: isOpen, closedY, openY });
    };

    // --- 1. AWAKENING CELL B-4 (x: -4..4, z: -4..4) ---
    wall(0, -4, 8.4, 0.4);
    wall(-4, 0, 0.4, 8.4);
    wall(4, 0, 0.4, 8.4);
    wall(-2.6, 4, 2.8, 0.4);
    wall(2.6, 4, 2.8, 0.4);
    addDoor('door_cell', 0, 4, 0, !!flags.cellUnlocked);

    // Cell Bed & Medical Monitor
    wall(-2.7, -1.8, 1.3, 2.3, 0.65, darkMetal);
    const cellTerm = wall(2.8, 2.2, 0.9, 0.8, 1.3, darkMetal);
    this._addScreen(cellTerm, 0x00e5ff, [0, 0.35, -0.42]);
    this._addInteractable('term_cell', 'terminal', cellTerm, new THREE.Vector3(2.8, 1.0, 2.2), 2.5, 'Terminal da Cela B-4', 'Cell B-4 Terminal');

    // --- 2. CORRIDOR ALPHA (x: -2.5..2.5, z: 4..24) ---
    wall(-2.5, 6.0, 0.4, 4.0);
    wall(-2.5, 19.0, 0.4, 10.0);
    wall(2.5, 7.0, 0.4, 6.0);
    wall(2.5, 19.0, 0.4, 10.0);

    // Overhead pipes & cable conduits
    for (let z = 6; z <= 38; z += 4) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 8), darkMetal);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(-1.6, 3.4, z);
      this.root.add(pipe);
    }

    // Security Camera in Corridor
    this._addSecurityCamera(1.9, 3.2, 8.5);
    this._addSecurityCamera(-1.9, 3.2, 22.0);

    // Document in Corridor
    this._addDocument('doc_memo', -1.8, 0.9, 15.5, 'Memorando #04', 'Memo #04');

    // --- 3. STORAGE & MAINTENANCE DEPOT (x: -12..-2.5, z: 6..16) ---
    wall(-7.25, 6, 9.5, 0.4);
    wall(-12, 11, 0.4, 10.4);
    wall(-4.75, 16, 4.5, 0.4);
    wall(-10.75, 16, 2.5, 0.4);
    addDoor('door_secret', -8.25, 16, 0, !!flags.secretUnlocked, 0xf59e0b);

    // Shelves, Fuse, Breaker, & Secret Keypad
    wall(-10.6, 9, 1.2, 2.8, 2.0, darkMetal);
    const fuseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.45, 10),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04 })
    );
    fuseMesh.position.set(-10.0, 1.15, 13.5);
    this.root.add(fuseMesh);
    this._addInteractable('item_fuse', 'pickup', fuseMesh, new THREE.Vector3(-10.0, 1.15, 13.5), 2.4, 'Fusível Industrial', 'Industrial Fuse');

    const breaker = wall(-3.1, 14.8, 0.8, 0.4, 1.6, darkMetal);
    this._addScreen(breaker, flags.powerRestored ? 0x22c55e : 0xef4444, [0, 0.2, -0.22]);
    this._addInteractable('puzzle_breaker', 'breaker', breaker, new THREE.Vector3(-3.1, 1.2, 14.8), 2.5, 'Painel Disjuntor', 'Power Breaker Panel');

    const secretPad = wall(-6.6, 15.6, 0.5, 0.3, 1.4, darkMetal);
    this._addScreen(secretPad, 0xf59e0b, [0, 0.1, -0.17]);
    this._addInteractable('puzzle_secret_pad', 'keypad_secret', secretPad, new THREE.Vector3(-6.6, 1.2, 15.6), 2.4, 'Painel Secreto (3 dígitos)', 'Secret Panel (3 digits)');

    // --- SECRET ARCHIVE (x: -12..-6, z: 16..22) ---
    wall(-12, 19, 0.4, 6);
    wall(-6, 19, 0.4, 6);
    wall(-9, 22, 6.4, 0.4);
    this._addDocument('doc_secret', -9, 1.0, 20.4, 'Arquivo Confidencial Eco', 'Classified Echo File');

    // --- 4. LABORATORY WING (x: 2.5..13, z: 7..17) ---
    wall(7.75, 7, 10.5, 0.4);
    wall(13, 12, 0.4, 10.4);
    wall(4.3, 17, 3.6, 0.4);
    wall(10.8, 17, 4.4, 0.4);
    addDoor('door_lab', 2.5, 12, Math.PI / 2, !!flags.powerRestored, 0xef4444);
    addDoor('door_obs', 7.35, 17, 0, !!flags.circuitSolved, 0x06b6d4);

    // Lab Specimen Pods + Circuit Puzzle
    const podMat = new THREE.MeshStandardMaterial({ color: 0x0e7490, emissive: 0x083344 });
    wall(10.8, 10.2, 1.4, 1.4, 2.8, podMat);
    wall(10.8, 13.8, 1.4, 1.4, 2.8, podMat);
    const circuitBox = wall(12.4, 12.0, 0.5, 1.2, 1.5, darkMetal);
    this._addScreen(circuitBox, 0x22d3ee, [-0.27, 0.2, 0]);
    this._addInteractable('puzzle_circuit', 'circuit', circuitBox, new THREE.Vector3(12.4, 1.2, 12.0), 2.6, 'Placa de Circuito', 'Circuit Board');
    this._addDocument('doc_incident', 6.5, 0.9, 9.2, 'Relatório de Incidente', 'Incident Report');

    // --- 5. OBSERVATION ROOM (x: 4..13, z: 17..25) ---
    wall(4, 21, 0.4, 8);
    wall(13, 21, 0.4, 8);
    wall(8.5, 25, 9.4, 0.4, 1.2, wallMat);
    wall(8.5, 25, 9.4, 0.2, 2.4, glassMat, false); // Observation glass window!
    this._addDocument('doc_code', 9.8, 0.9, 22.8, 'Nota do Supervisor', 'Supervisor Note');

    // --- 6. CONTROL ROOM & SERVER VAULT (x: -6..6, z: 24..34) ---
    wall(-4.25, 24, 3.5, 0.4);
    wall(4.25, 24, 3.5, 0.4);
    wall(-6, 29, 0.4, 10);
    wall(6, 29, 0.4, 10);
    wall(-3.75, 34, 4.5, 0.4);
    wall(3.75, 34, 4.5, 0.4);
    addDoor('door_control', 0, 24, 0, !!flags.controlUnlocked, 0xf43f5e);
    addDoor('door_core', 0, 34, 0, !!flags.serverOverride, 0xf43f5e);

    const ctrlPad = wall(-1.8, 23.6, 0.5, 0.3, 1.4, darkMetal);
    this._addScreen(ctrlPad, 0xf43f5e, [0, 0.1, -0.17]);
    this._addInteractable('puzzle_control_pad', 'keypad_control', ctrlPad, new THREE.Vector3(-1.8, 1.2, 23.6), 2.5, 'Teclado Sala de Controle', 'Control Room Keypad');

    // Blinking Server Racks + Main Override Terminal
    wall(-4.6, 28, 1.2, 3.5, 2.6, darkMetal);
    wall(4.6, 28, 1.2, 3.5, 2.6, darkMetal);
    const serverTerm = wall(0, 31.2, 1.5, 0.9, 1.3, darkMetal);
    this._addScreen(serverTerm, 0x00e5ff, [0, 0.35, -0.47]);
    this._addInteractable('puzzle_server', 'terminal_server', serverTerm, new THREE.Vector3(0, 1.2, 31.2), 2.7, 'Terminal Principal ARIA-9', 'ARIA-9 Main Terminal');

    // --- 7. EXPERIMENTAL CORE & ELEVATOR BAY (x: -8..8, z: 34..48) ---
    wall(-8, 41, 0.4, 14);
    wall(8, 41, 0.4, 14);
    wall(0, 48, 16.4, 0.4);

    // Central Glowing Containment Core
    this.coreGroup = new THREE.Group();
    this.coreGroup.position.set(0, 1.8, 40);
    const coreRing = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.1, 1),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x006688, wireframe: true })
    );
    const coreEye = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 16, 16),
      new THREE.MeshBasicMaterial({ color: flags.coreShutdown ? 0x22c55e : 0xff2a4b })
    );
    this.coreGroup.add(coreRing, coreEye);
    this.root.add(this.coreGroup);
    this.colliders.push({ minX: -1.1, maxX: 1.1, minZ: 38.9, maxZ: 41.1, active: true });
    this._addInteractable('core_switch', 'core_shutdown', coreRing, new THREE.Vector3(0, 1.6, 40), 3.0, 'Desligamento do Núcleo', 'Core Containment Switch');

    // Escape Elevator Door at z = 47.4
    const elevMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 3.2, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x052e16, metalness: 0.6 })
    );
    elevMesh.position.set(0, 1.6, 47.4);
    this.root.add(elevMesh);
    this._addInteractable('elevator_escape', 'elevator', elevMesh, new THREE.Vector3(0, 1.6, 47.4), 3.2, 'Elevador de Superfície', 'Surface Elevator');

    // --- LIGHTING & ATMOSPHERE ---
    const amb = new THREE.AmbientLight(0x16243b, 0.7);
    this.root.add(amb);

    const addCeilLight = (x, z, color = 0x38bdf8, intensity = 6.5, dist = 14) => {
      const pl = new THREE.PointLight(color, intensity, dist);
      pl.position.set(x, 3.3, z);
      this.root.add(pl);
      this.lights.push({ light: pl, baseIntensity: intensity, phase: Math.random() * 6.28 });
    };

    addCeilLight(0, 0, 0x38bdf8, 6.0, 12);
    addCeilLight(0, 11, 0x22d3ee, 5.5, 13);
    addCeilLight(-7.5, 11, 0x10b981, 5.5, 13);
    addCeilLight(8, 12, 0x06b6d4, 6.0, 14);
    addCeilLight(8.5, 21, 0x38bdf8, 5.5, 12);
    addCeilLight(0, 29, 0x0ea5e9, 7.0, 15);
    addCeilLight(0, 40, 0x00e5ff, 9.0, 18);

    // Red Emergency Alarm Lights
    const addAlarm = (x, z) => {
      const al = new THREE.PointLight(0xff1e38, 4.5, 11);
      al.position.set(x, 3.4, z);
      this.root.add(al);
      this.alarmLights.push(al);
    };
    addAlarm(0, 18);
    addAlarm(0, 35);

    // Floating dust particles
    const count = Math.min(180, maxParticles);
    const posArr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      posArr[i * 3] = (Math.random() - 0.5) * 26;
      posArr[i * 3 + 1] = Math.random() * 3.5;
      posArr[i * 3 + 2] = Math.random() * 52 - 4;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    this.dustPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.055, transparent: true, opacity: 0.45 })
    );
    this.root.add(this.dustPoints);
  }

  _addScreen(parent, color, offset) {
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.32),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    scr.position.set(...offset);
    parent.add(scr);
  }

  _addDocument(id, x, y, z, labelPt, labelEn) {
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.8, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    desk.position.set(x, 0.4, z);
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.03, 0.42),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    sheet.position.set(x, 0.83, z);
    this.root.add(desk, sheet);
    this.colliders.push({ minX: x - 0.55, maxX: x + 0.55, minZ: z - 0.35, maxZ: z + 0.35, active: true });
    this._addInteractable(id, 'document', sheet, new THREE.Vector3(x, 0.85, z), 2.4, labelPt, labelEn);
  }

  _addSecurityCamera(x, y, z) {
    const camHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.18, 0.38),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
    );
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xff2a3c }));
    eye.position.set(0, 0, 0.2);
    camHead.add(eye);
    camHead.position.set(x, y, z);
    this.root.add(camHead);
    this.cameras.push(camHead);
  }

  _addInteractable(id, type, mesh, pos, radius, labelPt, labelEn) {
    this.interactables.push({ id, type, mesh, pos, radius, labelPt, labelEn, active: true });
  }

  openDoor(id) {
    const d = this.doors.get(id);
    if (!d || d.open) return false;
    d.open = true;
    d.collider.active = false;
    d.stripe.material.color.setHex(0x22c55e);
    return true;
  }

  update(dt, playerPos, mood = 'cold') {
    const t = performance.now() * 0.001;

    // Slide doors smoothly open
    this.doors.forEach((d) => {
      const targetY = d.open ? d.openY : d.closedY;
      d.mesh.position.y += (targetY - d.mesh.position.y) * Math.min(1, dt * 6);
    });

    // Security cameras watch player
    this.cameras.forEach((c) => {
      c.lookAt(playerPos.x, playerPos.y - 0.3, playerPos.z);
    });

    // Subtle light flicker depending on ARIA-9 mood
    const flickerAmt = mood === 'manipulative' ? 0.35 : mood === 'curious' ? 0.5 : 0.12;
    this.lights.forEach((l) => {
      const n = Math.sin(t * 7.5 + l.phase) * Math.sin(t * 17.3 + l.phase);
      l.light.intensity = l.baseIntensity * (1 - Math.max(0, n) * flickerAmt);
    });

    // Alarm pulse
    const pulse = (Math.sin(t * 4.5) * 0.5 + 0.5) * (mood === 'cold' ? 2.2 : 6.5);
    this.alarmLights.forEach((al) => {
      al.intensity = pulse;
    });

    if (this.coreGroup) {
      this.coreGroup.rotation.y += dt * 0.9;
      this.coreGroup.rotation.x += dt * 0.4;
    }
  }

  dispose() {
    this.scene.remove(this.root);
    this.colliders = [];
    this.doors.clear();
    this.interactables = [];
  }
}
