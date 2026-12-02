import * as THREE from '../../../lib/three.module.js';
import { cloneGLB, loadTexture } from '../../../assets/materials/assetLibrary.js';

export const MAP_CATALOG = [
  {
    id: 'city',
    name: 'CITY MAYHEM',
    desc: 'Avenidas asfaltadas, arranha-céus envidraçados, árvores, postes, barreiras e rampas.',
    terrainType: 'Asfalto Urbano & Calçadas',
    obstacles: 'Barreiras Jersey, Barris, Caixotes e Rampas Metálicas',
    skyColor: 0x6ba4d9,
    fogColor: 0x7cb0de,
    groundColor: 0x262b34,
    accentColor: 0xff5a1f,
    spawnPos: { x: 0, y: 1.8, z: -4 },
    raceCheckpoints: [
      { x: 0, y: 1.5, z: 32 },
      { x: 38, y: 1.5, z: 46 },
      { x: 40, y: 1.5, z: -6 },
      { x: 16, y: 1.5, z: -46 },
      { x: -34, y: 1.5, z: -42 },
      { x: -38, y: 1.5, z: 18 },
      { x: 0, y: 1.5, z: 0 },
    ],
    presets: {
      default: { pos: [34, 22, -32], look: [0, 3, 12] },
      aerial: { pos: [0, 74, -48], look: [0, 0, 8] },
      front: { pos: [0, 7, -34], look: [0, 3, 24] },
      side: { pos: [52, 14, 14], look: [0, 3, 14] },
      cinematic: { pos: [-38, 16, 46], look: [0, 4, 8] },
    },
  },
  {
    id: 'night',
    name: 'NIGHT RUSH',
    desc: 'Rodovia noturna iluminada por portais neon, palmeiras, postes e mega-rampas turbo.',
    terrainType: 'Rodovia Expressa Noturna',
    obstacles: 'Portais Neon, Postes, Barris Tóxicos e Turbo Pads',
    skyColor: 0x050918,
    fogColor: 0x070c1f,
    groundColor: 0x111827,
    accentColor: 0x00e5ff,
    spawnPos: { x: 0, y: 1.8, z: -4 },
    raceCheckpoints: [
      { x: 0, y: 1.5, z: 32 },
      { x: 0, y: 1.5, z: 66 },
      { x: 42, y: 1.5, z: 32 },
      { x: 42, y: 1.5, z: -36 },
      { x: -28, y: 1.5, z: -42 },
      { x: -28, y: 1.5, z: 8 },
      { x: 0, y: 1.5, z: 0 },
    ],
    presets: {
      default: { pos: [26, 15, -36], look: [0, 3, 14] },
      aerial: { pos: [0, 72, -40], look: [0, 0, 10] },
      front: { pos: [0, 6, -38], look: [0, 3, 20] },
      side: { pos: [44, 12, 10], look: [0, 3, 10] },
      cinematic: { pos: [-30, 11, 44], look: [0, 3, 6] },
    },
  },
  {
    id: 'arena',
    name: 'DESTRUCTION ARENA',
    desc: 'Coliseu industrial de demolição com arquibancadas, rampas inclinadas e braço esmagador.',
    terrainType: 'Concreto Industrial Reforçado',
    obstacles: 'Braço Giratório Central, Arquibancadas e Torres de Barris',
    skyColor: 0x1b131d,
    fogColor: 0x1e1520,
    groundColor: 0x27272a,
    accentColor: 0xf43f5e,
    spawnPos: { x: 0, y: 1.8, z: -36 },
    raceCheckpoints: [
      { x: 0, y: 1.5, z: -14 },
      { x: 26, y: 1.5, z: 18 },
      { x: 0, y: 1.5, z: 38 },
      { x: -28, y: 1.5, z: 22 },
      { x: -34, y: 1.5, z: -22 },
      { x: 24, y: 1.5, z: -28 },
      { x: 0, y: 1.5, z: -36 },
    ],
    presets: {
      default: { pos: [38, 22, -38], look: [0, 2, 0] },
      aerial: { pos: [0, 70, -32], look: [0, 0, 0] },
      front: { pos: [0, 9, -46], look: [0, 2, 0] },
      side: { pos: [48, 12, 0], look: [0, 2, 0] },
      cinematic: { pos: [-34, 14, 34], look: [0, 2, 0] },
    },
  },
  {
    id: 'desert',
    name: 'DESERT CHAOS',
    desc: 'Cânion desértico com mesas rochosas, arco natural de pedra, cactos e saltos sobre ponte.',
    terrainType: 'Areia Ondulada & Rocha de Cânion',
    obstacles: 'Arco Natural, Mesas Rochosas, Cactos e Ponte de Acrobacia',
    skyColor: 0xc26e3a,
    fogColor: 0xba6939,
    groundColor: 0x9a6b3e,
    accentColor: 0xf59e0b,
    spawnPos: { x: 0, y: 1.8, z: -4 },
    raceCheckpoints: [
      { x: 0, y: 1.5, z: 34 },
      { x: 0, y: 1.5, z: 62 },
      { x: 40, y: 1.5, z: 34 },
      { x: 40, y: 1.5, z: -18 },
      { x: -16, y: 1.5, z: -42 },
      { x: -40, y: 1.5, z: 14 },
      { x: 0, y: 1.5, z: 0 },
    ],
    presets: {
      default: { pos: [36, 18, -32], look: [0, 3, 18] },
      aerial: { pos: [0, 68, -38], look: [0, 2, 16] },
      front: { pos: [0, 7, -34], look: [0, 4, 24] },
      side: { pos: [48, 12, 22], look: [0, 4, 22] },
      cinematic: { pos: [-34, 13, 46], look: [0, 4, 20] },
    },
  },
];

export function getMapSpec(id) {
  return MAP_CATALOG.find((m) => m.id === id) || MAP_CATALOG[0];
}

export class MapBuilder {
  constructor(scene, physics = null) {
    this.scene = scene;
    this.physics = physics;
    this.mapGroup = new THREE.Group();
    this.scene.add(this.mapGroup);
    this.kinematicUpdaters = [];
    this.boostPads = [];
    this.checkpoints = [];
    this.lodObjects = [];
  }

  async build(mapId, shadowsEnabled = true, lodDistance = 150) {
    const spec = getMapSpec(mapId);
    this.scene.background = new THREE.Color(spec.skyColor);
    this.scene.fog = new THREE.Fog(spec.fogColor, 55, 220);

    // Lighting tailored to each map atmosphere
    const hemi = new THREE.HemisphereLight(
      mapId === 'night' ? 0x38bdf8 : mapId === 'desert' ? 0xfed7aa : 0xe0f2fe,
      0x1e293b,
      mapId === 'night' ? 0.65 : 1.05
    );
    this.mapGroup.add(hemi);

    const dir = new THREE.DirectionalLight(
      mapId === 'night' ? 0x93c5fd : mapId === 'desert' ? 0xffedd5 : 0xfffbeb,
      mapId === 'night' ? 1.0 : 1.85
    );
    dir.position.set(45, 72, 35);
    dir.castShadow = shadowsEnabled;
    if (shadowsEnabled) {
      dir.shadow.mapSize.set(1024, 1024);
      dir.shadow.camera.near = 5;
      dir.shadow.camera.far = 190;
      const d = 70;
      dir.shadow.camera.left = -d;
      dir.shadow.camera.right = d;
      dir.shadow.camera.top = d;
      dir.shadow.camera.bottom = -d;
    }
    this.mapGroup.add(dir);

    // Textured Ground Floor
    const groundTexUrl =
      mapId === 'desert'
        ? '../../assets/textures/sand.png'
        : mapId === 'arena'
          ? '../../assets/textures/concrete.png'
          : '../../assets/textures/concrete.png';
    const groundTex = loadTexture(groundTexUrl, 22, 22);
    const groundMesh = new THREE.Mesh(
      new THREE.BoxGeometry(190, 2, 190),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        color: mapId === 'desert' ? 0xeab676 : mapId === 'night' ? 0x334155 : 0x64748b,
        roughness: 0.88,
        metalness: 0.08,
      })
    );
    groundMesh.position.set(0, -1, 0);
    groundMesh.receiveShadow = true;
    this.mapGroup.add(groundMesh);
    this.physics?.createStaticBox(95, 1, 95, { x: 0, y: -1, z: 0 }, undefined, 0.9, 0.1, 'ground');

    // Paved Asphalt Road Strips where relevant
    if (mapId === 'city' || mapId === 'night') {
      const roadTex = loadTexture('../../assets/textures/asphalt.png', 1, 14);
      const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.72, metalness: 0.1 });
      const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 175), roadMat);
      mainRoad.rotation.x = -Math.PI / 2;
      mainRoad.position.y = 0.03;
      mainRoad.receiveShadow = true;
      this.mapGroup.add(mainRoad);

      const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 175), roadMat);
      crossRoad.rotation.x = -Math.PI / 2;
      crossRoad.rotation.z = Math.PI / 2;
      crossRoad.position.set(0, 0.035, 8);
      crossRoad.receiveShadow = true;
      this.mapGroup.add(crossRoad);
    }

    // Perimeter Guardrails
    const wallTex = loadTexture('../../assets/textures/hazard.png', 24, 1);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.7 });
    [
      [0, 1.4, 91, 91, 1.4, 1.2],
      [0, 1.4, -91, 91, 1.4, 1.2],
      [91, 1.4, 0, 1.2, 1.4, 91],
      [-91, 1.4, 0, 1.2, 1.4, 91],
    ].forEach(([x, y, z, hx, hy, hz]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), wallMat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      this.mapGroup.add(m);
      this.physics?.createStaticBox(hx, hy, hz, { x, y, z }, undefined, 0.75, 0.25, 'wall');
    });

    if (mapId === 'city') {
      await this._buildCityMayhem(shadowsEnabled, lodDistance);
    } else if (mapId === 'night') {
      await this._buildNightRush(shadowsEnabled, lodDistance);
    } else if (mapId === 'arena') {
      await this._buildDestructionArena(shadowsEnabled, lodDistance);
    } else {
      await this._buildDesertChaos(shadowsEnabled, lodDistance);
    }

    // Per-Map Clean Race Checkpoints with tall visible beacon pillar
    const cpCoords = spec.raceCheckpoints || [
      { x: 0, y: 1.5, z: 32 },
      { x: 38, y: 1.5, z: 46 },
      { x: 40, y: 1.5, z: -6 },
      { x: 16, y: 1.5, z: -46 },
      { x: -34, y: 1.5, z: -42 },
      { x: -38, y: 1.5, z: 18 },
      { x: 0, y: 1.5, z: 0 },
    ];
    cpCoords.forEach((cp, idx) => {
      const cpGroup = new THREE.Group();
      cpGroup.position.set(cp.x, cp.y, cp.z);

      const mat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0x22c55e : 0xfacc15,
        transparent: true,
        opacity: 0.85,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.3, 8, 28), mat);
      ring.position.y = 2.2;

      const beamMat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0x22c55e : 0xfacc15,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, 18, 14, 1, true), beamMat);
      beam.position.y = 9.0;

      cpGroup.add(ring, beam);
      cpGroup.visible = false;
      this.mapGroup.add(cpGroup);
      this.checkpoints.push({
        pos: new THREE.Vector3(cp.x, cp.y, cp.z),
        radius: 6.8,
        mesh: cpGroup,
        ringMat: mat,
        beamMat,
      });
    });
  }

  async _placeGLBWithLOD(url, x, y, z, yawDeg, scale, shadows, lodDist, colliderBox = null, tag = 'env') {
    const model = await cloneGLB(url, shadows, shadows);
    const lod = new THREE.LOD();
    model.scale.setScalar(scale);
    lod.addLevel(model, 0);

    // Lightweight LOD far level (empty group beyond draw threshold on mobile)
    const emptyFar = new THREE.Group();
    lod.addLevel(emptyFar, lodDist);
    lod.position.set(x, y, z);
    lod.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    this.mapGroup.add(lod);
    this.lodObjects.push(lod);

    if (colliderBox && this.physics) {
      const [hx, hy, hz] = colliderBox;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), lod.rotation.y);
      this.physics.createStaticBox(
        hx * scale,
        hy * scale,
        hz * scale,
        { x, y: y + hy * scale, z },
        { x: q.x, y: q.y, z: q.z, w: q.w },
        0.75,
        0.25,
        tag
      );
    }
    return lod;
  }

  async _addRamp(x, y, z, angleDeg, yawDeg = 0, shadows = true) {
    const ramp = await cloneGLB('../../assets/models/props/ramp_stunt.glb', shadows, shadows);
    const e = new THREE.Euler(THREE.MathUtils.degToRad(-angleDeg), THREE.MathUtils.degToRad(yawDeg), 0, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(e);
    ramp.position.set(x, y, z);
    ramp.quaternion.copy(q);
    this.mapGroup.add(ramp);

    this.physics?.createStaticBox(
      3.6,
      0.32,
      5.5,
      { x, y, z },
      { x: q.x, y: q.y, z: q.z, w: q.w },
      0.88,
      0.08,
      'ramp'
    );
  }

  async _addBarrier(x, z, yawDeg, shadows) {
    await this._placeGLBWithLOD('../../assets/models/props/barrier_jersey.glb', x, 0, z, yawDeg, 1.0, shadows, 160, [1.4, 0.48, 0.35], 'barrier');
  }

  async _addBarrelStack(cx, cz, rows = 3, shadows = true) {
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < rows - r; i++) {
        const x = cx + (i - (rows - r - 1) * 0.5) * 0.96;
        const y = 0.52 + r * 0.98;
        const barrel = await cloneGLB('../../assets/models/props/barrel_hazard.glb', shadows, shadows);
        barrel.position.set(x, y, cz);
        this.mapGroup.add(barrel);
        this.physics?.createDynamicBox(0.38, 0.48, 0.38, { x, y, z: cz }, undefined, 22, 0.6, 0.4, barrel, 'barrel');
      }
    }
  }

  async _addCrateStack(cx, cz, count = 3, shadows = true) {
    for (let i = 0; i < count; i++) {
      const y = 0.45 + i * 0.88;
      const crate = await cloneGLB('../../assets/models/props/crate_wood.glb', shadows, shadows);
      crate.position.set(cx, y, cz);
      this.mapGroup.add(crate);
      this.physics?.createDynamicBox(0.42, 0.42, 0.42, { x: cx, y, z: cz }, undefined, 24, 0.65, 0.35, crate, 'crate');
    }
  }

  _addBoostPad(x, z, yawDeg = 0, color = 0x00e5ff) {
    const tex = loadTexture('../../assets/textures/hazard.png', 1, 2);
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.12, 7.2),
      new THREE.MeshStandardMaterial({ map: tex, color, emissive: color, emissiveIntensity: 0.45 })
    );
    pad.position.set(x, 0.08, z);
    pad.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    this.mapGroup.add(pad);
    const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), pad.rotation.y);
    this.boostPads.push({ pos: new THREE.Vector3(x, 0.5, z), radius: 3.6, dir });
  }

  async _buildCityMayhem(shadows, lodDist) {
    const towers = [
      ['building_tower', -24, 34, 0, 1.3],
      ['building_tower', 26, 36, 90, 1.5],
      ['building_midrise', -24, -24, 0, 1.2],
      ['building_midrise', 26, -24, 180, 1.3],
      ['building_tower', -48, 8, 90, 1.2],
      ['building_midrise', 50, 8, -90, 1.25],
    ];
    for (const [model, x, z, yaw, sc] of towers) {
      await this._placeGLBWithLOD(`../../assets/models/environment/${model}.glb`, x, 0, z, yaw, sc, shadows, lodDist + 40, [4.6, 12, 4.6], 'building');
    }

    // Urban Oak Trees & Streetlights lining avenues
    const trees = [
      [-11, 18], [11, 18], [-11, -12], [11, -12], [-22, 18], [22, 18], [-32, -8], [32, -8],
    ];
    for (const [tx, tz] of trees) {
      await this._placeGLBWithLOD('../../assets/models/environment/tree_oak.glb', tx, 0, tz, Math.random() * 360, 1.15, shadows, lodDist, [0.45, 2.2, 0.45], 'tree');
    }

    for (let z = -30; z <= 45; z += 25) {
      await this._placeGLBWithLOD('../../assets/models/environment/streetlight.glb', -8.2, 0, z, 0, 1.0, false, lodDist);
      await this._placeGLBWithLOD('../../assets/models/environment/streetlight.glb', 8.2, 0, z, 180, 1.0, false, lodDist);
    }

    await this._addBarrier(-14, 4, 90, shadows);
    await this._addBarrier(14, 12, 90, shadows);
    await this._addRamp(0, 1.3, 24, 19, 0, shadows);
    await this._addRamp(0, 1.3, -26, 19, 180, shadows);
    await this._addRamp(28, 1.4, 8, 21, 90, shadows);

    this._addBoostPad(0, 10, 0, 0xf97316);
    this._addBoostPad(17, 8, 90, 0x0ea5e9);

    await this._addBarrelStack(0, 38, 3, shadows);
    await this._addBarrelStack(-16, 18, 3, shadows);
    await this._addCrateStack(14, -18, 3, shadows);
  }

  async _buildNightRush(shadows, lodDist) {
    // Neon Highway Arches
    for (let z = -32; z <= 56; z += 22) {
      await this._placeGLBWithLOD('../../assets/models/environment/neon_arch.glb', 0, 0, z, 0, 1.0, false, lodDist + 30);
    }
    // Palm trees & background skyline
    for (let z = -42; z <= 48; z += 18) {
      await this._placeGLBWithLOD('../../assets/models/environment/tree_palm.glb', -12.5, 0, z, 20, 1.05, shadows, lodDist, [0.42, 2.6, 0.42], 'tree');
      await this._placeGLBWithLOD('../../assets/models/environment/tree_palm.glb', 12.5, 0, z, 200, 1.05, shadows, lodDist, [0.42, 2.6, 0.42], 'tree');
    }
    await this._placeGLBWithLOD('../../assets/models/environment/building_tower.glb', -32, 0, 28, 0, 1.4, shadows, lodDist + 50, [4.6, 12, 4.6], 'building');
    await this._placeGLBWithLOD('../../assets/models/environment/building_tower.glb', 32, 0, -18, 90, 1.4, shadows, lodDist + 50, [4.6, 12, 4.6], 'building');

    await this._addRamp(0, 1.4, 22, 21, 0, shadows);
    await this._addRamp(0, 1.4, 54, 21, 180, shadows);
    await this._addRamp(-28, 1.4, -10, 20, 0, shadows);

    this._addBoostPad(0, 8, 0, 0x00e5ff);
    this._addBoostPad(0, -18, 180, 0xd946ef);
    this._addBoostPad(-28, -28, 0, 0x00e5ff);

    await this._addBarrelStack(0, 36, 4, shadows);
    await this._addCrateStack(20, 16, 3, shadows);
  }

  async _buildDestructionArena(shadows, lodDist) {
    // 4 Stadium Grandstands around coliseum
    await this._placeGLBWithLOD('../../assets/models/environment/arena_grandstand.glb', 0, 0, 68, 180, 1.5, shadows, lodDist + 40);
    await this._placeGLBWithLOD('../../assets/models/environment/arena_grandstand.glb', 0, 0, -68, 0, 1.5, shadows, lodDist + 40);
    await this._placeGLBWithLOD('../../assets/models/environment/arena_grandstand.glb', 68, 0, 0, -90, 1.5, shadows, lodDist + 40);
    await this._placeGLBWithLOD('../../assets/models/environment/arena_grandstand.glb', -68, 0, 0, 90, 1.5, shadows, lodDist + 40);

    await this._addRamp(0, 1.3, 22, 20, 0, shadows);
    await this._addRamp(0, 1.3, -22, 20, 180, shadows);
    await this._addRamp(24, 1.3, 0, 20, -90, shadows);
    await this._addRamp(-24, 1.3, 0, 20, 90, shadows);
    this._addBoostPad(0, 7, 0, 0xf43f5e);

    // Sculpted GLB Rotating Sweeper Rig
    const armMesh = await cloneGLB('../../assets/models/props/sweeper_rig.glb', shadows, shadows);
    armMesh.position.set(0, 1.15, 0);
    this.mapGroup.add(armMesh);
    const armBody = this.physics?.createKinematicBox(11, 0.55, 0.65, { x: 0, y: 1.15, z: 0 }, undefined, 'sweeper')?.body;

    let angle = 0;
    this.kinematicUpdaters.push((dt) => {
      angle += dt * 1.4;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      armMesh.quaternion.copy(q);
      armBody?.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    });

    await this._addBarrelStack(16, 16, 4, shadows);
    await this._addBarrelStack(-16, -16, 4, shadows);
    await this._addCrateStack(-16, 16, 3, shadows);
  }

  async _buildDesertChaos(shadows, lodDist) {
    // Sculpted Mesas, Natural Stone Arch (yaw=0 straddles track along X!) & Saguaro Cacti
    await this._placeGLBWithLOD('../../assets/models/environment/canyon_arch.glb', 0, 0, 34, 0, 1.25, shadows, lodDist + 50);
    // Solid colliders for left & right stone legs of the Canyon Arch (middle stays wide open!)
    this.physics?.createStaticBox(2.2, 6.0, 2.6, { x: -11.2, y: 6.0, z: 34 }, undefined, 0.85, 0.25, 'rock');
    this.physics?.createStaticBox(2.2, 6.0, 2.6, { x: 11.2, y: 6.0, z: 34 }, undefined, 0.85, 0.25, 'rock');

    const mesas = [
      [-28, 25, 25, 1.4],
      [28, 22, -40, 1.5],
      [-30, -28, 60, 1.4],
      [28, -32, 120, 1.2],
    ];
    for (const [mx, mz, yaw, sc] of mesas) {
      await this._placeGLBWithLOD('../../assets/models/environment/rock_mesa.glb', mx, 0, mz, yaw, sc, shadows, lodDist + 40, [3.6, 3.2, 3.6], 'rock');
    }

    const cacti = [
      [-10, 14], [12, 18], [-15, -10], [18, -14], [-22, 44], [22, 44],
    ];
    for (const [cx, cz] of cacti) {
      await this._placeGLBWithLOD('../../assets/models/environment/cactus_saguaro.glb', cx, 0, cz, Math.random() * 360, 1.15, shadows, lodDist, [0.4, 1.6, 0.4], 'cactus');
    }

    await this._addRamp(0, 1.4, 20, 21, 0, shadows);
    await this._addRamp(0, 1.4, 48, 21, 180, shadows);
    this._addBoostPad(0, 7, 0, 0xf59e0b);
    this._addBoostPad(-15, -18, 45, 0xf59e0b);

    await this._addBarrelStack(12, 6, 3, shadows);
    await this._addCrateStack(-12, -20, 3, shadows);
  }

  update(dt, vehicle, camera = null) {
    for (let i = 0; i < this.kinematicUpdaters.length; i++) {
      this.kinematicUpdaters[i](dt);
    }
    if (camera) {
      for (let i = 0; i < this.lodObjects.length; i++) {
        this.lodObjects[i].update(camera);
      }
    }
    if (vehicle?.body) {
      const vp = vehicle.root.position;
      for (let i = 0; i < this.boostPads.length; i++) {
        const pad = this.boostPads[i];
        if (vp.distanceTo(pad.pos) < pad.radius && Math.abs(vp.y - pad.pos.y) < 2.2) {
          const imp = pad.dir.clone().multiplyScalar(vehicle.spec.mass * 24 * dt);
          vehicle.body.applyImpulse({ x: imp.x, y: 0, z: imp.z }, true);
        }
      }
    }
  }

  setCheckpointsVisible(visible, activeIndex = 0) {
    this.checkpoints.forEach((cp, idx) => {
      cp.mesh.visible = visible;
      if (visible) {
        const isActive = idx === activeIndex;
        const passed = idx < activeIndex;
        cp.ringMat.color.setHex(isActive ? 0x22c55e : passed ? 0x0ea5e9 : 0x64748b);
        cp.ringMat.opacity = isActive ? 0.92 : passed ? 0.28 : 0.45;
        cp.beamMat.color.setHex(isActive ? 0x22c55e : 0x64748b);
        cp.beamMat.opacity = isActive ? 0.28 : 0.0;
        cp.mesh.scale.setScalar(isActive ? 1.18 : 0.82);
      }
    });
  }

  dispose() {
    this.scene.remove(this.mapGroup);
    this.kinematicUpdaters = [];
    this.boostPads = [];
    this.checkpoints = [];
    this.lodObjects = [];
  }
}
