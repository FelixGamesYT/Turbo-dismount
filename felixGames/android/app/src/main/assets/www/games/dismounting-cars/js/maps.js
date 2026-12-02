import * as THREE from '../../../lib/three.module.js';

export const MAP_CATALOG = [
  {
    id: 'city',
    name: 'CITY MAYHEM',
    desc: 'Avenidas urbanas, prédios, rampas de salto, barreiras e caixotes.',
    skyColor: 0x1e293b,
    fogColor: 0x1e293b,
    groundColor: 0x262b34,
    accentColor: 0xff5a1f,
  },
  {
    id: 'night',
    name: 'NIGHT RUSH',
    desc: 'Rodovia noturna neon com mega-rampas, postes iluminados e turbo pads.',
    skyColor: 0x050814,
    fogColor: 0x050814,
    groundColor: 0x111827,
    accentColor: 0x00e5ff,
  },
  {
    id: 'arena',
    name: 'DESTRUCTION ARENA',
    desc: 'Coliseu de demolição com braço giratório, pirâmide de barris e rampas.',
    skyColor: 0x181016,
    fogColor: 0x181016,
    groundColor: 0x27272a,
    accentColor: 0xf43f5e,
  },
  {
    id: 'desert',
    name: 'DESERT CHAOS',
    desc: 'Cânion desértico com dunas, pilares rochosos e pontes de acrobacia.',
    skyColor: 0x3b2214,
    fogColor: 0x4a2c18,
    groundColor: 0x9a6b3e,
    accentColor: 0xf59e0b,
  },
];

export function getMapSpec(id) {
  return MAP_CATALOG.find((m) => m.id === id) || MAP_CATALOG[0];
}

export class MapBuilder {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.mapGroup = new THREE.Group();
    this.scene.add(this.mapGroup);
    this.kinematicUpdaters = [];
    this.boostPads = [];     // { pos, radius, dir }
    this.checkpoints = [];   // { pos, radius, mesh }
  }

  build(mapId, shadowsEnabled = true) {
    const spec = getMapSpec(mapId);
    this.scene.background = new THREE.Color(spec.skyColor);
    this.scene.fog = new THREE.Fog(spec.fogColor, 45, 210);

    // Lighting
    const hemi = new THREE.HemisphereLight(
      mapId === 'night' ? 0x38bdf8 : 0xfef3c7,
      0x0f172a,
      mapId === 'night' ? 0.65 : 1.0
    );
    this.mapGroup.add(hemi);

    const dir = new THREE.DirectionalLight(
      mapId === 'night' ? 0x93c5fd : 0xfffbeb,
      mapId === 'night' ? 1.1 : 1.7
    );
    dir.position.set(45, 68, 35);
    dir.castShadow = shadowsEnabled;
    if (shadowsEnabled) {
      dir.shadow.mapSize.set(1024, 1024);
      dir.shadow.camera.near = 5;
      dir.shadow.camera.far = 180;
      const d = 65;
      dir.shadow.camera.left = -d;
      dir.shadow.camera.right = d;
      dir.shadow.camera.top = d;
      dir.shadow.camera.bottom = -d;
    }
    this.mapGroup.add(dir);

    // Ground floor (180 x 180)
    const groundGeo = new THREE.BoxGeometry(190, 2, 190);
    const groundMat = new THREE.MeshStandardMaterial({
      color: spec.groundColor,
      roughness: 0.85,
      metalness: 0.1,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.set(0, -1, 0);
    groundMesh.receiveShadow = true;
    this.mapGroup.add(groundMesh);
    this.physics.createStaticBox(95, 1, 95, { x: 0, y: -1, z: 0 }, undefined, 0.9, 0.1, 'ground');

    const grid = new THREE.GridHelper(180, 45, spec.accentColor, 0x334155);
    grid.position.y = 0.02;
    this.mapGroup.add(grid);

    // Arena Boundary Walls
    this._addWall(0, 2.5, 92, 92, 2.5, 1.5, 0x334155);
    this._addWall(0, 2.5, -92, 92, 2.5, 1.5, 0x334155);
    this._addWall(92, 2.5, 0, 1.5, 2.5, 92, 0x334155);
    this._addWall(-92, 2.5, 0, 1.5, 2.5, 92, 0x334155);

    if (mapId === 'city') {
      this._buildCityMayhem();
    } else if (mapId === 'night') {
      this._buildNightRush();
    } else if (mapId === 'arena') {
      this._buildDestructionArena();
    } else {
      this._buildDesertChaos();
    }

    // Standard Race Checkpoints loop across the map
    const cpCoords = [
      { x: 0, y: 1.5, z: 28 },
      { x: 35, y: 1.5, z: 45 },
      { x: 45, y: 1.5, z: 0 },
      { x: 25, y: 1.5, z: -45 },
      { x: -25, y: 1.5, z: -40 },
      { x: -38, y: 1.5, z: 10 },
      { x: 0, y: 1.5, z: 0 },
    ];
    cpCoords.forEach((cp, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(4.2, 0.28, 8, 24),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? 0x22c55e : 0xfacc15, transparent: true, opacity: 0.78 })
      );
      ring.position.set(cp.x, cp.y + 2.2, cp.z);
      ring.visible = false;
      this.mapGroup.add(ring);
      this.checkpoints.push({ pos: new THREE.Vector3(cp.x, cp.y, cp.z), radius: 5.5, mesh: ring });
    });
  }

  _addWall(x, y, z, hx, hy, hz, color = 0x475569) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2),
      new THREE.MeshStandardMaterial({ color, roughness: 0.75 })
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.mapGroup.add(mesh);
    this.physics.createStaticBox(hx, hy, hz, { x, y, z }, undefined, 0.75, 0.25, 'wall');
    return mesh;
  }

  _addRamp(x, y, z, width, length, angleDeg, yawDeg = 0, color = 0xff5a1f) {
    const thickness = 0.6;
    const e = new THREE.Euler(THREE.MathUtils.degToRad(-angleDeg), THREE.MathUtils.degToRad(yawDeg), 0, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(e);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, thickness, length),
      new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.2 })
    );
    mesh.position.set(x, y, z);
    mesh.quaternion.copy(q);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.mapGroup.add(mesh);

    this.physics.createStaticBox(
      width * 0.5,
      thickness * 0.5,
      length * 0.5,
      { x, y, z },
      { x: q.x, y: q.y, z: q.z, w: q.w },
      0.85,
      0.08,
      'ramp'
    );
  }

  _addBoostPad(x, z, yawDeg = 0, color = 0x00e5ff) {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.14, 7.5),
      new THREE.MeshBasicMaterial({ color })
    );
    pad.position.set(x, 0.08, z);
    pad.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    this.mapGroup.add(pad);
    const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), pad.rotation.y);
    this.boostPads.push({ pos: new THREE.Vector3(x, 0.5, z), radius: 3.6, dir });
  }

  _addProp(x, y, z, size = 0.85, color = 0xd97706, mass = 26, tag = 'crate') {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size, size, size),
      new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.15 })
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    this.mapGroup.add(mesh);
    this.physics.createDynamicBox(size * 0.5, size * 0.5, size * 0.5, { x, y, z }, undefined, mass, 0.6, 0.4, mesh, tag);
  }

  _addBarrelStack(cx, cz, rows = 3, color = 0xef4444) {
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < rows - r; i++) {
        const x = cx + (i - (rows - r - 1) * 0.5) * 1.1;
        const y = 0.6 + r * 1.08;
        this._addProp(x, y, cz, 0.95, color, 22, 'barrel');
      }
    }
  }

  _buildCityMayhem() {
    // Skyscrapers around avenues
    const buildings = [
      [-32, 16, 40, 10, 16, 10, 0x334155],
      [32, 22, 42, 10, 22, 10, 0x1e293b],
      [-34, 18, -32, 11, 18, 11, 0x475569],
      [36, 15, -34, 12, 15, 12, 0x334155],
      [0, 14, 65, 18, 14, 8, 0x1e293b],
    ];
    buildings.forEach(([x, y, z, hx, hy, hz, c]) => this._addWall(x, y, z, hx, hy, hz, c));

    // Jump ramps & platforms
    this._addRamp(0, 1.3, 24, 7.5, 11, 19, 0, 0xf97316);
    this._addRamp(0, 1.3, -26, 7.5, 11, 19, 180, 0xf97316);
    this._addRamp(30, 1.4, 8, 6.5, 12, 21, 90, 0x0ea5e9);
    this._addWall(0, 1.6, 45, 7, 1.6, 7, 0x475569); // Stunt platform

    this._addBoostPad(0, 11, 0, 0xf97316);
    this._addBoostPad(18, 8, 90, 0x0ea5e9);

    this._addBarrelStack(0, 38, 3, 0xef4444);
    this._addBarrelStack(-16, 18, 3, 0xf59e0b);
    this._addBarrelStack(16, -24, 3, 0xef4444);
  }

  _buildNightRush() {
    // Neon pillars & streetlights
    for (let z = -60; z <= 60; z += 24) {
      this._addWall(-14, 4, z, 0.8, 4, 0.8, 0x0ea5e9);
      this._addWall(14, 4, z, 0.8, 4, 0.8, 0xd946ef);
    }
    this._addRamp(0, 1.6, 22, 8.5, 13, 22, 0, 0x06b6d4);
    this._addRamp(0, 1.6, 54, 8.5, 13, 22, 180, 0xd946ef);
    this._addRamp(-28, 1.5, -10, 7, 11, 20, 0, 0x22d3ee);

    this._addBoostPad(0, 8, 0, 0x00e5ff);
    this._addBoostPad(0, -18, 180, 0xd946ef);
    this._addBoostPad(-28, -28, 0, 0x00e5ff);

    this._addBarrelStack(0, 36, 4, 0x06b6d4);
    this._addBarrelStack(22, 18, 3, 0xd946ef);
  }

  _buildDestructionArena() {
    // Sloped perimeter walls / banked corners
    this._addRamp(0, 2.2, 58, 22, 12, 26, 180, 0xf43f5e);
    this._addRamp(0, 2.2, -58, 22, 12, 26, 0, 0xf43f5e);
    this._addRamp(58, 2.2, 0, 22, 12, 26, -90, 0xf43f5e);
    this._addRamp(-58, 2.2, 0, 22, 12, 26, 90, 0xf43f5e);

    // Central cross-ramps
    this._addRamp(0, 1.2, 18, 7, 9, 20, 0, 0xf59e0b);
    this._addRamp(0, 1.2, -18, 7, 9, 20, 180, 0xf59e0b);
    this._addBoostPad(0, 6, 0, 0xf43f5e);

    // Rotating Kinematic Sweeper Arm in the center!
    const armMesh = new THREE.Mesh(
      new THREE.BoxGeometry(22, 1.1, 1.3),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x4c0519, metalness: 0.6, roughness: 0.3 })
    );
    armMesh.position.set(0, 1.15, 0);
    armMesh.castShadow = true;
    this.mapGroup.add(armMesh);
    const { body: armBody } = this.physics.createKinematicBox(11, 0.55, 0.65, { x: 0, y: 1.15, z: 0 }, undefined, 'sweeper');

    let angle = 0;
    this.kinematicUpdaters.push((dt) => {
      angle += dt * 1.45;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      armMesh.quaternion.copy(q);
      armBody.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    });

    this._addBarrelStack(16, 16, 4, 0xfbbf24);
    this._addBarrelStack(-16, -16, 4, 0xef4444);
  }

  _buildDesertChaos() {
    // Canyon rock pillars
    [
      [-26, 7, 25, 4.5, 7, 4.5],
      [28, 9, 22, 5.5, 9, 5.5],
      [-30, 8, -28, 5, 8, 5],
      [26, 6, -32, 4, 6, 4],
    ].forEach(([x, y, z, hx, hy, hz]) => this._addWall(x, y, z, hx, hy, hz, 0x7c2d12));

    // Dune ramps + elevated bridge
    this._addRamp(0, 1.6, 20, 8, 12, 20, 0, 0xd97706);
    this._addWall(0, 3.1, 35, 4, 0.4, 9, 0x92400e); // Stunt bridge deck
    this._addRamp(0, 1.6, 50, 8, 12, 20, 180, 0xd97706);

    this._addBoostPad(0, 7, 0, 0xf59e0b);
    this._addBoostPad(-15, -18, 45, 0xf59e0b);

    this._addBarrelStack(12, 34, 3, 0xf59e0b);
    this._addBarrelStack(-12, -20, 3, 0xb45309);
  }

  update(dt, vehicle) {
    for (let i = 0; i < this.kinematicUpdaters.length; i++) {
      this.kinematicUpdaters[i](dt);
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
        cp.mesh.material.color.setHex(idx === activeIndex ? 0x22c55e : 0x64748b);
        cp.mesh.scale.setScalar(idx === activeIndex ? 1.15 : 0.85);
      }
    });
  }

  dispose() {
    this.scene.remove(this.mapGroup);
    this.kinematicUpdaters = [];
    this.boostPads = [];
    this.checkpoints = [];
  }
}
