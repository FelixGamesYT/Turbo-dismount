import * as THREE from '../../../lib/three.module.js';
import { cloneGLB, loadTexture } from '../../../assets/materials/assetLibrary.js';

export class FacilityBuilder {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.colliders = [];     // { minX, maxX, minZ, maxZ, active: true, id }
    this.doors = new Map();  // doorId -> { mesh, stripe, collider, open: false, openY, closedY }
    this.interactables = []; // { id, type, mesh, pos, radius, labelPt, labelEn, active: true }
    this.cameras = [];       // security camera heads tracking player
    this.lights = [];
    this.alarmLights = [];
    this.coreGroup = null;
    this.coreRingInner = null;
    this.dustPoints = null;
  }

  async build(flags, maxParticles = 100) {
    const wallTex = loadTexture('../../assets/textures/concrete.png', 2, 1);
    const floorTex = loadTexture('../../assets/textures/metal_brushed.png', 16, 22);
    const hazardTex = loadTexture('../../assets/textures/hazard.png', 4, 1);

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      color: 0x64748b,
      roughness: 0.72,
      metalness: 0.25,
    });
    const darkMetal = new THREE.MeshStandardMaterial({
      map: loadTexture('../../assets/textures/metal_brushed.png', 1, 1),
      color: 0x1e293b,
      roughness: 0.44,
      metalness: 0.68,
    });
    const trimTeal = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.45,
      metalness: 0.35,
      emissive: 0x042f2e,
      emissiveIntensity: 0.5,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.5,
      metalness: 0.3,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0x334155,
      roughness: 0.62,
      metalness: 0.35,
    });
    const ceilMat = new THREE.MeshStandardMaterial({
      map: loadTexture('../../assets/textures/concrete.png', 12, 18),
      color: 0x0f172a,
      roughness: 0.88,
      metalness: 0.15,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.1,
    });

    // Preload Cold Trace GLB props in parallel
    const [
      blastDoorTpl,
      terminalDeskTpl,
      chairTpl,
      cryopodTpl,
      serverRackTpl,
    ] = await Promise.all([
      cloneGLB('../../assets/models/props/cold_blast_door.glb', false, true).catch(() => null),
      cloneGLB('../../assets/models/props/cold_terminal_desk.glb', false, true).catch(() => null),
      cloneGLB('../../assets/models/props/cold_chair.glb', false, true).catch(() => null),
      cloneGLB('../../assets/models/props/cold_cryopod.glb', false, true).catch(() => null),
      cloneGLB('../../assets/models/props/cold_server_rack.glb', false, true).catch(() => null),
    ]);

    // Main Floor & Ceiling spanning entire facility
    const floor = new THREE.Mesh(new THREE.BoxGeometry(40, 0.4, 62), floorMat);
    floor.position.set(0, -0.2, 20);
    floor.receiveShadow = true;
    this.root.add(floor);

    const ceil = new THREE.Mesh(new THREE.BoxGeometry(40, 0.4, 62), ceilMat);
    ceil.position.set(0, 3.8, 20);
    this.root.add(ceil);

    // Helper to place solid wall + collider + industrial wainscot stripe
    const wall = (x, z, w, d, h = 3.6, mat = wallMat, solid = true, addTrim = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, h * 0.5, z);
      m.castShadow = false;
      m.receiveShadow = true;
      this.root.add(m);

      if (addTrim && h >= 3.0 && mat === wallMat) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.14, d + 0.03), trimTeal);
        stripe.position.set(x, 1.05, z);
        this.root.add(stripe);
      }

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

      const doorGroup = new THREE.Group();
      if (blastDoorTpl) {
        const model = blastDoorTpl.clone(true);
        model.rotation.y = rotY;
        doorGroup.add(model);
      } else {
        const fallback = new THREE.Mesh(
          new THREE.BoxGeometry(rotY === 0 ? w : d, h, rotY === 0 ? d : w),
          darkMetal
        );
        doorGroup.add(fallback);
      }

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(rotY === 0 ? w * 0.78 : d + 0.06, 0.12, rotY === 0 ? d + 0.06 : w * 0.78),
        new THREE.MeshBasicMaterial({ color: isOpen ? 0x22c55e : color })
      );
      stripe.position.y = 0.32;
      doorGroup.add(stripe);

      // Door threshold hazard strip on floor
      const thresh = new THREE.Mesh(
        new THREE.BoxGeometry(rotY === 0 ? w + 0.2 : 0.6, 0.03, rotY === 0 ? 0.6 : w + 0.2),
        hazardMat
      );
      thresh.position.set(x, 0.015, z);
      this.root.add(thresh);

      const closedY = h * 0.5;
      const openY = h * 1.45;
      doorGroup.position.set(x, isOpen ? openY : closedY, z);
      this.root.add(doorGroup);

      const hw = (rotY === 0 ? w : d) * 0.5;
      const hd = (rotY === 0 ? d : w) * 0.5;
      const col = { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, active: !isOpen };
      this.colliders.push(col);
      this.doors.set(id, { mesh: doorGroup, stripe, collider: col, open: isOpen, closedY, openY });
    };

    const placeGLBProp = (tpl, x, y, z, rotY = 0, scale = 1) => {
      if (!tpl) return null;
      const obj = tpl.clone(true);
      obj.position.set(x, y, z);
      obj.rotation.y = rotY;
      if (scale !== 1) obj.scale.setScalar(scale);
      this.root.add(obj);
      return obj;
    };

    // --- 1. AWAKENING CELL B-4 (x: -4..4, z: -4..4) ---
    wall(0, -4, 8.4, 0.4);
    wall(-4, 0, 0.4, 8.4);
    wall(4, 0, 0.4, 8.4);
    wall(-2.6, 4, 2.8, 0.4);
    wall(2.6, 4, 2.8, 0.4);
    addDoor('door_cell', 0, 4, 0, !!flags.cellUnlocked);

    // Cell Medical Bed (sculpted frame + mattress + pillow)
    const bedFrame = new THREE.Group();
    const bBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 2.3), darkMetal);
    bBase.position.y = 0.18;
    const bMattress = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.22, 2.15),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
    );
    bMattress.position.y = 0.47;
    const bPillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.12, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 })
    );
    bPillow.position.set(0, 0.62, -0.75);
    bedFrame.add(bBase, bMattress, bPillow);
    bedFrame.position.set(-2.7, 0, -1.8);
    this.root.add(bedFrame);
    this.colliders.push({ minX: -3.35, maxX: -2.05, minZ: -2.95, maxZ: -0.65, active: true });

    // Cell B-4 Dual-Screen Terminal Desk + Chair
    const cellTermMesh = placeGLBProp(terminalDeskTpl, 2.8, 0, 2.2, Math.PI);
    placeGLBProp(chairTpl, 2.8, 0, 1.3, 0);
    const cellTermObj = cellTermMesh || wall(2.8, 2.2, 0.9, 0.8, 1.3, darkMetal, false, false);
    this.colliders.push({ minX: 2.2, maxX: 3.4, minZ: 1.75, maxZ: 2.65, active: true });
    this._addInteractable('term_cell', 'terminal', cellTermObj, new THREE.Vector3(2.8, 1.05, 2.2), 2.5, 'Terminal da Cela B-4', 'Cell B-4 Terminal');

    // --- 2. CORRIDOR ALPHA (x: -2.5..2.5, z: 4..24) ---
    wall(-2.5, 6.0, 0.4, 4.0);
    wall(-2.5, 19.0, 0.4, 10.0);
    wall(2.5, 7.4, 0.4, 6.8);
    wall(2.5, 18.6, 0.4, 10.8);

    // Overhead pipes & flanged joints
    const flangeGeo = new THREE.TorusGeometry(0.14, 0.035, 8, 16);
    for (let z = 6; z <= 38; z += 4) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 10), darkMetal);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(-1.6, 3.4, z);
      const flange = new THREE.Mesh(flangeGeo, trimTeal);
      flange.position.set(-1.6, 3.4, z - 1.9);
      const pipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 8), darkMetal);
      pipe2.rotation.x = Math.PI / 2;
      pipe2.position.set(1.6, 3.46, z);
      this.root.add(pipe, flange, pipe2);
    }

    // Security Cameras in Corridor
    this._addSecurityCamera(1.9, 3.2, 8.5);
    this._addSecurityCamera(-1.9, 3.2, 22.0);

    // Document in Corridor
    this._addDocument('doc_memo', -1.8, 0.9, 15.5, 'Memorando #04', 'Memo #04', terminalDeskTpl, chairTpl);

    // --- 3. STORAGE & MAINTENANCE DEPOT (x: -12..-2.5, z: 6..16) ---
    wall(-7.25, 6, 9.5, 0.4);
    wall(-12, 11, 0.4, 10.4);
    wall(-4.75, 16, 4.5, 0.4);
    wall(-10.75, 16, 2.5, 0.4);
    addDoor('door_secret', -8.25, 16, 0, !!flags.secretUnlocked, 0xf59e0b);

    // Storage Server/Supply Racks (GLB) + Fuse + Breaker + Secret Keypad
    placeGLBProp(serverRackTpl, -10.6, 0, 8.2, Math.PI / 2);
    placeGLBProp(serverRackTpl, -10.6, 0, 9.8, Math.PI / 2);
    this.colliders.push({ minX: -11.2, maxX: -10.0, minZ: 7.5, maxZ: 10.5, active: true });

    // Glowing Industrial Fuse on crate pedestal
    const fusePedestal = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.85), darkMetal);
    fusePedestal.position.set(-10.0, 0.475, 13.5);
    this.root.add(fusePedestal);
    const fuseGroup = new THREE.Group();
    const fuseCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.46, 14),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.6 })
    );
    const capGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
    const capTop = new THREE.Mesh(capGeo, capMat);
    capTop.position.y = 0.23;
    const capBot = new THREE.Mesh(capGeo, capMat);
    capBot.position.y = -0.23;
    fuseGroup.add(fuseCore, capTop, capBot);
    fuseGroup.position.set(-10.0, 1.2, 13.5);
    this.root.add(fuseGroup);
    this._addInteractable('item_fuse', 'pickup', fuseGroup, new THREE.Vector3(-10.0, 1.15, 13.5), 2.4, 'Fusível Industrial', 'Industrial Fuse');

    const breaker = wall(-3.1, 14.8, 0.8, 0.4, 1.6, darkMetal, true, false);
    this._addScreen(breaker, flags.powerRestored ? 0x22c55e : 0xef4444, [0, 0.25, -0.22]);
    this._addInteractable('puzzle_breaker', 'breaker', breaker, new THREE.Vector3(-3.1, 1.2, 14.8), 2.5, 'Painel Disjuntor', 'Power Breaker Panel');

    const secretPad = wall(-6.6, 15.6, 0.5, 0.3, 1.4, darkMetal, true, false);
    this._addScreen(secretPad, 0xf59e0b, [0, 0.15, -0.17]);
    this._addInteractable('puzzle_secret_pad', 'keypad_secret', secretPad, new THREE.Vector3(-6.6, 1.2, 15.6), 2.4, 'Painel Secreto (3 dígitos)', 'Secret Panel (3 digits)');

    // --- SECRET ARCHIVE (x: -12..-6, z: 16..22) ---
    wall(-12, 19, 0.4, 6);
    wall(-6, 19, 0.4, 6);
    wall(-9, 22, 6.4, 0.4);
    this._addDocument('doc_secret', -9, 1.0, 20.4, 'Arquivo Confidencial Eco', 'Classified Echo File', terminalDeskTpl, chairTpl);

    // --- 4. LABORATORY WING (x: 2.5..13, z: 7..17) ---
    wall(7.75, 7, 10.5, 0.4);
    wall(13, 12, 0.4, 10.4);
    wall(4.3, 17, 3.6, 0.4);
    wall(10.8, 17, 4.4, 0.4);
    addDoor('door_lab', 2.5, 12, Math.PI / 2, !!flags.powerRestored, 0xef4444);
    addDoor('door_obs', 7.35, 17, 0, !!flags.circuitSolved, 0x06b6d4);

    // Lab Specimen Cryo Pods (GLB) + Circuit Puzzle
    placeGLBProp(cryopodTpl, 10.8, 0, 10.2, -Math.PI / 2);
    placeGLBProp(cryopodTpl, 10.8, 0, 13.8, -Math.PI / 2);
    this.colliders.push({ minX: 10.0, maxX: 11.6, minZ: 9.4, maxZ: 11.0, active: true });
    this.colliders.push({ minX: 10.0, maxX: 11.6, minZ: 13.0, maxZ: 14.6, active: true });

    const circuitBox = wall(12.4, 12.0, 0.5, 1.2, 1.5, darkMetal, true, false);
    this._addScreen(circuitBox, 0x22d3ee, [-0.27, 0.25, 0]);
    this._addInteractable('puzzle_circuit', 'circuit', circuitBox, new THREE.Vector3(12.4, 1.2, 12.0), 2.6, 'Placa de Circuito', 'Circuit Board');
    this._addDocument('doc_incident', 6.5, 0.9, 9.2, 'Relatório de Incidente', 'Incident Report', terminalDeskTpl, chairTpl);

    // --- 5. OBSERVATION ROOM (x: 4..13, z: 17..25) ---
    wall(4, 21, 0.4, 8);
    wall(13, 21, 0.4, 8);
    wall(8.5, 25, 9.4, 0.4, 1.2, wallMat, true, false);
    wall(8.5, 25, 9.4, 0.2, 2.4, glassMat, false, false);
    this._addDocument('doc_code', 9.8, 0.9, 22.8, 'Nota do Supervisor', 'Supervisor Note', terminalDeskTpl, chairTpl);

    // --- 6. CONTROL ROOM & SERVER VAULT (x: -6..6, z: 24..34) ---
    wall(-3.6, 24, 4.8, 0.4);
    wall(3.6, 24, 4.8, 0.4);
    wall(-6, 29, 0.4, 10);
    wall(6, 29, 0.4, 10);
    wall(-3.6, 34, 4.8, 0.4);
    wall(3.6, 34, 4.8, 0.4);
    addDoor('door_control', 0, 24, 0, !!flags.controlUnlocked, 0xf43f5e);
    addDoor('door_core', 0, 34, 0, !!flags.serverOverride, 0xf43f5e);

    const ctrlPad = wall(-1.8, 23.6, 0.5, 0.3, 1.4, darkMetal, true, false);
    this._addScreen(ctrlPad, 0xf43f5e, [0, 0.15, -0.17]);
    this._addInteractable('puzzle_control_pad', 'keypad_control', ctrlPad, new THREE.Vector3(-1.8, 1.2, 23.6), 2.5, 'Teclado Sala de Controle', 'Control Room Keypad');

    // Blinking Server Racks (GLB) + Main ARIA-9 Terminal Desk (GLB)
    [26.7, 28.0, 29.3].forEach((rz) => {
      placeGLBProp(serverRackTpl, -4.6, 0, rz, Math.PI / 2);
      placeGLBProp(serverRackTpl, 4.6, 0, rz, -Math.PI / 2);
    });
    this.colliders.push({ minX: -5.2, maxX: -4.0, minZ: 26.1, maxZ: 29.9, active: true });
    this.colliders.push({ minX: 4.0, maxX: 5.2, minZ: 26.1, maxZ: 29.9, active: true });

    const serverTermMesh = placeGLBProp(terminalDeskTpl, 0, 0, 31.2, Math.PI, 1.15);
    placeGLBProp(chairTpl, 0, 0, 30.2, 0);
    const serverTermObj = serverTermMesh || wall(0, 31.2, 1.5, 0.9, 1.3, darkMetal, false, false);
    this.colliders.push({ minX: -0.75, maxX: 0.75, minZ: 30.7, maxZ: 31.7, active: true });
    if (!serverTermMesh) {
      this._addScreen(serverTermObj, 0x00e5ff, [0, 1.1, -0.35]);
    }
    this._addInteractable('puzzle_server', 'terminal_server', serverTermObj, new THREE.Vector3(0, 1.2, 31.2), 2.7, 'Terminal Principal ARIA-9', 'ARIA-9 Main Terminal');

    // --- 7. EXPERIMENTAL CORE & ELEVATOR BAY (x: -8..8, z: 34..48) ---
    wall(-8, 41, 0.4, 14);
    wall(8, 41, 0.4, 14);
    wall(0, 48, 16.4, 0.4);

    // Central Glowing Containment Core (multi-ring gyro + pedestal)
    const corePedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.45, 20), darkMetal);
    corePedestal.position.set(0, 0.225, 40);
    const coreHazard = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 0.04, 24), hazardMat);
    coreHazard.position.set(0, 0.02, 40);
    this.root.add(corePedestal, coreHazard);

    this.coreGroup = new THREE.Group();
    this.coreGroup.position.set(0, 1.85, 40);
    const coreRing = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.1, 1),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x006688, wireframe: true })
    );
    this.coreRingInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.045, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, metalness: 0.8, roughness: 0.2 })
    );
    const coreEye = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 18, 18),
      new THREE.MeshBasicMaterial({ color: flags.coreShutdown ? 0x22c55e : 0xff2a4b })
    );
    this.coreGroup.add(coreRing, this.coreRingInner, coreEye);
    this.root.add(this.coreGroup);
    this.colliders.push({ minX: -1.2, maxX: 1.2, minZ: 38.8, maxZ: 41.2, active: true });
    this._addInteractable('core_switch', 'core_shutdown', coreRing, new THREE.Vector3(0, 1.6, 40), 3.0, 'Desligamento do Núcleo', 'Core Containment Switch');

    // Escape Elevator Door at z = 47.4
    const elevGroup = new THREE.Group();
    if (blastDoorTpl) {
      const eModel = blastDoorTpl.clone(true);
      eModel.scale.set(1.25, 1.02, 1.1);
      elevGroup.add(eModel);
    } else {
      elevGroup.add(new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.2, 0.4), darkMetal));
    }
    const elevBeacon = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.18, 0.44),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    elevBeacon.position.y = 1.3;
    elevGroup.add(elevBeacon);
    elevGroup.position.set(0, 1.6, 47.4);
    this.root.add(elevGroup);
    this._addInteractable('elevator_escape', 'elevator', elevGroup, new THREE.Vector3(0, 1.6, 47.4), 3.2, 'Elevador de Superfície', 'Surface Elevator');

    // --- LIGHTING & ATMOSPHERE ---
    const amb = new THREE.AmbientLight(0x1e3a5f, 0.78);
    this.root.add(amb);

    const addCeilLight = (x, z, color = 0x38bdf8, intensity = 6.8, dist = 14) => {
      const pl = new THREE.PointLight(color, intensity, dist);
      pl.position.set(x, 3.3, z);
      const fixture = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.08, 0.35),
        new THREE.MeshBasicMaterial({ color })
      );
      fixture.position.set(x, 3.56, z);
      this.root.add(pl, fixture);
      this.lights.push({ light: pl, baseIntensity: intensity, phase: Math.random() * 6.28 });
    };

    addCeilLight(0, 0, 0x38bdf8, 6.5, 12);
    addCeilLight(0, 11, 0x22d3ee, 6.0, 13);
    addCeilLight(-7.5, 11, 0x10b981, 6.0, 13);
    addCeilLight(8, 12, 0x06b6d4, 6.5, 14);
    addCeilLight(8.5, 21, 0x38bdf8, 6.0, 12);
    addCeilLight(0, 29, 0x0ea5e9, 7.5, 15);
    addCeilLight(0, 40, 0x00e5ff, 9.5, 18);

    // Red Emergency Alarm Lights
    const addAlarm = (x, z) => {
      const al = new THREE.PointLight(0xff1e38, 4.5, 11);
      al.position.set(x, 3.4, z);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xff1e38 })
      );
      beacon.position.set(x, 3.55, z);
      this.root.add(al, beacon);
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

  _addDocument(id, x, y, z, labelPt, labelEn, deskTpl = null, chairTpl = null) {
    if (deskTpl) {
      const desk = deskTpl.clone(true);
      desk.position.set(x, 0, z);
      desk.scale.set(0.95, 0.62, 0.85);
      this.root.add(desk);
    } else {
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.8, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
      );
      desk.position.set(x, 0.4, z);
      this.root.add(desk);
    }
    if (chairTpl) {
      const ch = chairTpl.clone(true);
      ch.position.set(x + 0.1, 0, z - 0.68);
      ch.rotation.y = Math.PI * 0.15;
      this.root.add(ch);
    }
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.03, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, emissive: 0x334155, emissiveIntensity: 0.45 })
    );
    sheet.position.set(x, 0.56, z + 0.1);
    sheet.rotation.y = 0.25;
    this.root.add(sheet);
    this.colliders.push({ minX: x - 0.58, maxX: x + 0.58, minZ: z - 0.4, maxZ: z + 0.4, active: true });
    this._addInteractable(id, 'document', sheet, new THREE.Vector3(x, 0.85, z), 2.4, labelPt, labelEn);
  }

  _addSecurityCamera(x, y, z) {
    const camHead = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.18, 0.38),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 })
    );
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.15 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, 0.2);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04), new THREE.MeshBasicMaterial({ color: 0xff2a3c }));
    eye.position.set(0, 0, 0.26);
    camHead.add(body, lens, eye);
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
      if (this.coreRingInner) {
        this.coreRingInner.rotation.z -= dt * 1.4;
      }
    }
  }

  dispose() {
    this.scene.remove(this.root);
    this.colliders = [];
    this.doors.clear();
    this.interactables = [];
    this.cameras = [];
    this.lights = [];
    this.alarmLights = [];
  }
}
