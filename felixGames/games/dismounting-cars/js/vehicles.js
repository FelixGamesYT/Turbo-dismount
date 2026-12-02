import * as THREE from '../../../lib/three.module.js';
import RAPIER from '../../../lib/rapier.mjs';

export const VEHICLE_CATALOG = [
  {
    id: 'compact',
    name: 'Compacto Urbano',
    desc: 'Ágil, leve e perfeito para manobras rápidas.',
    mass: 920,
    engineForce: 15500,
    maxSpeed: 38,
    steerMax: 0.56,
    grip: 1.05,
    suspStiff: 28000,
    suspDamp: 2600,
    suspRest: 0.42,
    size: [1.75, 0.58, 3.55],
    cabinSize: [1.52, 0.54, 1.75],
    cabinOffset: [0, 0.52, -0.15],
    wheelRadius: 0.34,
    wheelWidth: 0.24,
    wheelBase: 1.18,
    trackWidth: 0.92,
    defaultColor: '#ff5a1f',
    openTop: false,
    hasBed: false,
  },
  {
    id: 'sedan',
    name: 'Sedan Executivo',
    desc: 'Equilibrado, estável em curvas e bom peso de colisão.',
    mass: 1280,
    engineForce: 20500,
    maxSpeed: 44,
    steerMax: 0.5,
    grip: 1.1,
    suspStiff: 34000,
    suspDamp: 3200,
    suspRest: 0.45,
    size: [1.86, 0.56, 4.35],
    cabinSize: [1.62, 0.52, 2.05],
    cabinOffset: [0, 0.5, -0.12],
    wheelRadius: 0.36,
    wheelWidth: 0.25,
    wheelBase: 1.48,
    trackWidth: 0.98,
    defaultColor: '#38bdf8',
    openTop: false,
    hasBed: false,
  },
  {
    id: 'sports',
    name: 'Super Esportivo',
    desc: 'Aceleração explosiva, centro de gravidade baixo e alta velocidade.',
    mass: 1120,
    engineForce: 28000,
    maxSpeed: 58,
    steerMax: 0.46,
    grip: 1.32,
    suspStiff: 42000,
    suspDamp: 3800,
    suspRest: 0.34,
    size: [1.96, 0.44, 4.3],
    cabinSize: [1.56, 0.4, 1.65],
    cabinOffset: [0, 0.38, -0.25],
    wheelRadius: 0.35,
    wheelWidth: 0.3,
    wheelBase: 1.46,
    trackWidth: 1.04,
    defaultColor: '#ef4444',
    openTop: false,
    hasBed: false,
    spoiler: true,
  },
  {
    id: 'vintage',
    name: 'Clássico 1968',
    desc: 'Suspensão macia, carroceria pesada e derrapagens estilosas.',
    mass: 1450,
    engineForce: 22500,
    maxSpeed: 42,
    steerMax: 0.52,
    grip: 0.88,
    suspStiff: 24000,
    suspDamp: 2100,
    suspRest: 0.52,
    size: [1.92, 0.58, 4.5],
    cabinSize: [1.64, 0.52, 1.9],
    cabinOffset: [0, 0.52, -0.25],
    wheelRadius: 0.38,
    wheelWidth: 0.24,
    wheelBase: 1.54,
    trackWidth: 1.0,
    defaultColor: '#f59e0b',
    openTop: false,
    hasBed: false,
  },
  {
    id: 'pickup',
    name: 'Picape 4x4',
    desc: 'Torque bruto, suspensão alta e força de impacto massiva.',
    mass: 1850,
    engineForce: 31000,
    maxSpeed: 43,
    steerMax: 0.48,
    grip: 1.15,
    suspStiff: 46000,
    suspDamp: 4100,
    suspRest: 0.58,
    size: [2.04, 0.68, 4.75],
    cabinSize: [1.84, 0.62, 1.65],
    cabinOffset: [0, 0.62, 0.45],
    wheelRadius: 0.46,
    wheelWidth: 0.32,
    wheelBase: 1.62,
    trackWidth: 1.08,
    defaultColor: '#10b981',
    openTop: false,
    hasBed: true,
  },
  {
    id: 'truck',
    name: 'Caminhão Pesado',
    desc: 'Inércia colossal capaz de esmagar obstáculos e lançar peças.',
    mass: 3400,
    engineForce: 49000,
    maxSpeed: 36,
    steerMax: 0.42,
    grip: 1.05,
    suspStiff: 78000,
    suspDamp: 6800,
    suspRest: 0.62,
    size: [2.35, 0.88, 5.9],
    cabinSize: [2.2, 1.15, 1.95],
    cabinOffset: [0, 0.95, 1.55],
    wheelRadius: 0.54,
    wheelWidth: 0.36,
    wheelBase: 2.05,
    trackWidth: 1.2,
    defaultColor: '#6366f1',
    openTop: false,
    hasBed: true,
  },
  {
    id: 'buggy',
    name: 'Buggy Duna',
    desc: 'Gaiola aberta, suspensão de longo curso e saltos absurdos.',
    mass: 780,
    engineForce: 19500,
    maxSpeed: 49,
    steerMax: 0.6,
    grip: 1.12,
    suspStiff: 24000,
    suspDamp: 2400,
    suspRest: 0.68,
    size: [1.85, 0.46, 3.65],
    cabinSize: [1.45, 0.56, 1.6],
    cabinOffset: [0, 0.48, -0.15],
    wheelRadius: 0.46,
    wheelWidth: 0.34,
    wheelBase: 1.32,
    trackWidth: 1.08,
    defaultColor: '#eab308',
    openTop: true,
    hasBed: false,
  },
  {
    id: 'race',
    name: 'Fórmula Turbo',
    desc: 'Máquina de corrida extrema com velocidade máxima absurda.',
    mass: 840,
    engineForce: 32000,
    maxSpeed: 66,
    steerMax: 0.48,
    grip: 1.48,
    suspStiff: 48000,
    suspDamp: 4200,
    suspRest: 0.32,
    size: [1.98, 0.36, 4.6],
    cabinSize: [0.95, 0.38, 1.4],
    cabinOffset: [0, 0.34, -0.25],
    wheelRadius: 0.36,
    wheelWidth: 0.36,
    wheelBase: 1.65,
    trackWidth: 1.08,
    defaultColor: '#06b6d4',
    openTop: true,
    hasBed: false,
    spoiler: true,
  },
];

export function getVehicleSpec(id) {
  return VEHICLE_CATALOG.find((v) => v.id === id) || VEHICLE_CATALOG[0];
}

export class VehicleRig {
  constructor(scene, physics, spec, customization, spawnPos = { x: 0, y: 2.0, z: 0 }, spawnYaw = 0) {
    this.scene = scene;
    this.physics = physics;
    this.spec = spec;
    this.customization = customization || {};
    this.paintColor = this.customization.color || spec.defaultColor;
    this.rimColor = this.customization.rimColor || '#e2e8f0';
    this.turboMult = 1 + ((this.customization.turboLevel || 1) - 1) * 0.16;
    this.suspMult = this.customization.suspensionStiffness || 1.0;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.detachables = {}; // key -> { mesh, detached, hp, halfExtents, localPos }
    this.wheels = [];      // { group, mesh, localAnchor, isFront, side, spinAngle, steerAngle, detached, grounded, compression }
    this.windshieldMesh = null;
    this.windshieldBroken = false;
    this.headlights = [];
    this.brakeLights = [];
    this.speedKmh = 0;
    this.isAirborne = false;
    this.isSkidding = false;
    this.engineDamage = 0;
    this.seatWorldPos = new THREE.Vector3();

    this._buildPhysicsBody(spawnPos, spawnYaw);
    this._buildVisualMesh();
  }

  _buildPhysicsBody(spawnPos, spawnYaw) {
    const [sx, sy, sz] = this.spec.size;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spawnYaw);
    const rbDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawnPos.x, spawnPos.y, spawnPos.z)
      .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
      .setLinearDamping(0.06)
      .setAngularDamping(0.28);

    this.body = this.physics.world.createRigidBody(rbDesc);

    const colDesc = RAPIER.ColliderDesc.cuboid(sx * 0.5, sy * 0.5, sz * 0.5)
      .setMass(this.spec.mass)
      .setFriction(0.25)
      .setRestitution(0.18)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    this.collider = this.physics.world.createCollider(colDesc, this.body);
    this.physics.registerColliderMeta(this.collider, { tag: 'vehicle', body: this.body, vehicle: this });
  }

  _buildVisualMesh() {
    const [sx, sy, sz] = this.spec.size;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: this.paintColor,
      metalness: 0.45,
      roughness: 0.32,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.4, roughness: 0.6 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.52,
      roughness: 0.1,
      metalness: 0.1,
    });

    // Main chassis core
    const chassisMesh = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.94, sy, sz * 0.86), bodyMat);
    chassisMesh.castShadow = true;
    chassisMesh.receiveShadow = true;
    this.root.add(chassisMesh);

    // Cabin / Rollcage
    const [cx, cy, cz] = this.spec.cabinSize;
    const [ox, oy, oz] = this.spec.cabinOffset;
    if (this.spec.openTop) {
      const cage = new THREE.Mesh(
        new THREE.BoxGeometry(cx, cy, cz),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, wireframe: true })
      );
      cage.position.set(ox, oy, oz);
      this.root.add(cage);
    } else {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(cx, cy, cz), bodyMat);
      cabin.position.set(ox, oy, oz);
      cabin.castShadow = true;
      this.root.add(cabin);

      // Windshield
      const ws = new THREE.Mesh(new THREE.BoxGeometry(cx * 0.9, cy * 0.72, 0.08), glassMat);
      ws.position.set(ox, oy + 0.02, oz + cz * 0.51);
      ws.rotation.x = -0.28;
      this.root.add(ws);
      this.windshieldMesh = ws;

      // Rear glass
      const rg = new THREE.Mesh(new THREE.BoxGeometry(cx * 0.86, cy * 0.65, 0.08), glassMat);
      rg.position.set(ox, oy + 0.02, oz - cz * 0.51);
      rg.rotation.x = 0.22;
      this.root.add(rg);
    }

    // Spoiler for sports/race
    if (this.spec.spoiler) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.96, 0.08, 0.34), darkMat);
      wing.position.set(0, sy * 0.5 + 0.38, -sz * 0.44);
      const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.14), darkMat);
      strutL.position.set(-sx * 0.3, sy * 0.5 + 0.18, -sz * 0.44);
      const strutR = strutL.clone();
      strutR.position.x = sx * 0.3;
      this.root.add(wing, strutL, strutR);
    }

    // Pickup/Truck cargo bed walls
    if (this.spec.hasBed) {
      const bedL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, sz * 0.42), bodyMat);
      bedL.position.set(-sx * 0.45, sy * 0.5 + 0.2, -sz * 0.24);
      const bedR = bedL.clone();
      bedR.position.x = sx * 0.45;
      this.root.add(bedL, bedR);
    }

    // Headlights & Taillights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    [-sx * 0.34, sx * 0.34].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), hlMat);
      hl.position.set(lx, 0.06, sz * 0.44);
      this.root.add(hl);
      this.headlights.push(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.08), tlMat);
      tl.position.set(lx, 0.08, -sz * 0.44);
      this.root.add(tl);
      this.brakeLights.push(tl);
    });

    // --- Detachable Parts ---
    const registerDetachable = (key, geo, mat, localPos, halfExtents, mass = 22) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(localPos);
      mesh.castShadow = true;
      this.root.add(mesh);
      this.detachables[key] = {
        key,
        mesh,
        localPos: localPos.clone(),
        halfExtents,
        mass,
        hp: 1.0,
        detached: false,
      };
    };

    // Front & Rear Bumpers
    registerDetachable(
      'frontBumper',
      new THREE.BoxGeometry(sx * 0.98, 0.24, 0.24),
      chromeMat,
      new THREE.Vector3(0, -sy * 0.18, sz * 0.49),
      [sx * 0.49, 0.12, 0.12],
      28
    );
    registerDetachable(
      'rearBumper',
      new THREE.BoxGeometry(sx * 0.98, 0.24, 0.22),
      chromeMat,
      new THREE.Vector3(0, -sy * 0.18, -sz * 0.49),
      [sx * 0.49, 0.12, 0.11],
      26
    );

    // Hood
    registerDetachable(
      'hood',
      new THREE.BoxGeometry(sx * 0.86, 0.09, sz * 0.28),
      bodyMat,
      new THREE.Vector3(0, sy * 0.52, sz * 0.28),
      [sx * 0.43, 0.05, sz * 0.14],
      24
    );

    // Left & Right Doors
    registerDetachable(
      'leftDoor',
      new THREE.BoxGeometry(0.1, sy * 0.88, sz * 0.34),
      bodyMat,
      new THREE.Vector3(-sx * 0.49, 0.04, 0.02),
      [0.06, sy * 0.44, sz * 0.17],
      22
    );
    registerDetachable(
      'rightDoor',
      new THREE.BoxGeometry(0.1, sy * 0.88, sz * 0.34),
      bodyMat,
      new THREE.Vector3(sx * 0.49, 0.04, 0.02),
      [0.06, sy * 0.44, sz * 0.17],
      22
    );

    // --- 4 Wheels (with Tires & Rims) ---
    const r = this.spec.wheelRadius;
    const w = this.spec.wheelWidth;
    const wb = this.spec.wheelBase;
    const tw = this.spec.trackWidth;
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.1 });
    const rimMat = new THREE.MeshStandardMaterial({ color: this.rimColor, roughness: 0.28, metalness: 0.78 });

    const wheelSpecs = [
      { key: 'wheel_fl', x: -tw, z: wb, front: true },
      { key: 'wheel_fr', x: tw, z: wb, front: true },
      { key: 'wheel_rl', x: -tw, z: -wb, front: false },
      { key: 'wheel_rr', x: tw, z: -wb, front: false },
    ];

    wheelSpecs.forEach((ws) => {
      const steerGroup = new THREE.Group();
      steerGroup.position.set(ws.x, -sy * 0.25, ws.z);
      this.scene.add(steerGroup);

      const spinMesh = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.58, w + 0.02, 10), rimMat);
      rim.rotation.z = Math.PI / 2;

      const hubSpoke = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, r * 0.95, r * 0.18), darkMat);
      spinMesh.add(tire, rim, hubSpoke);
      steerGroup.add(spinMesh);

      this.wheels.push({
        key: ws.key,
        steerGroup,
        spinMesh,
        localAnchor: new THREE.Vector3(ws.x, -sy * 0.1, ws.z),
        isFront: ws.front,
        side: Math.sign(ws.x),
        spinAngle: 0,
        steerAngle: 0,
        detached: false,
        grounded: false,
        compression: 0,
      });
    });
  }

  applyControls(dt, input, timeScale = 1.0) {
    if (!this.body) return;

    const t = this.body.translation();
    const rot = this.body.rotation();
    const quat = new THREE.Quaternion(rot.x, rot.y, rot.z, rot.w);

    this.root.position.set(t.x, t.y, t.z);
    this.root.quaternion.copy(quat);

    // Seat position for ragdoll dummy
    const [ox, oy, oz] = this.spec.cabinOffset;
    this.seatWorldPos.set(ox, oy - 0.05, oz + 0.05).applyQuaternion(quat).add(this.root.position);

    const localRight = new THREE.Vector3(1, 0, 0).applyQuaternion(quat).normalize();
    const localUp = new THREE.Vector3(0, 1, 0).applyQuaternion(quat).normalize();
    const localForward = new THREE.Vector3(0, 0, 1).applyQuaternion(quat).normalize();

    const lv = this.body.linvel();
    const velVec = new THREE.Vector3(lv.x, lv.y, lv.z);
    const forwardSpeed = velVec.dot(localForward);
    this.speedKmh = forwardSpeed * 3.6;

    // Brake light glow
    const braking = input.brake || input.throttle < 0;
    this.brakeLights.forEach((tl) => {
      tl.material.color.setHex(braking ? 0xff2222 : 0x7f1d1d);
    });

    const steerTarget = input.steer * this.spec.steerMax;
    const suspRest = this.spec.suspRest;
    const wheelR = this.spec.wheelRadius;
    const rayMax = suspRest + wheelR;
    const suspK = this.spec.suspStiff * this.suspMult;
    const suspD = this.spec.suspDamp * this.suspMult;

    let groundedCount = 0;
    let lateralSlide = 0;

    for (let i = 0; i < this.wheels.length; i++) {
      const w = this.wheels[i];
      if (w.detached) continue;

      if (w.isFront) {
        w.steerAngle += (steerTarget - w.steerAngle) * Math.min(1, dt * 10);
      } else {
        w.steerAngle = 0;
      }

      const worldAnchor = w.localAnchor.clone().applyQuaternion(quat).add(this.root.position);
      const rayDir = localUp.clone().negate();

      const ray = new RAPIER.Ray(
        { x: worldAnchor.x, y: worldAnchor.y, z: worldAnchor.z },
        { x: rayDir.x, y: rayDir.y, z: rayDir.z }
      );

      const hit = this.physics.world.castRay(
        ray,
        rayMax,
        true,
        undefined,
        undefined,
        this.collider,
        this.body
      );

      if (hit && hit.timeOfImpact <= rayMax) {
        w.grounded = true;
        groundedCount++;

        const distToGround = hit.timeOfImpact;
        const compression = Math.max(0, rayMax - distToGround);
        const velComp = (compression - w.compression) / Math.max(0.001, dt);
        w.compression = compression;

        const springForce = compression * suspK + velComp * suspD;
        const clampedForce = Math.max(0, Math.min(this.spec.mass * 55, springForce));
        const suspVec = localUp.clone().multiplyScalar(clampedForce * dt);
        this.body.applyImpulseAtPoint(
          { x: suspVec.x, y: suspVec.y, z: suspVec.z },
          { x: worldAnchor.x, y: worldAnchor.y, z: worldAnchor.z },
          true
        );

        // Wheel direction vectors
        const wheelQuat = quat.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), w.steerAngle));
        const wFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(wheelQuat).normalize();
        const wRight = new THREE.Vector3(1, 0, 0).applyQuaternion(wheelQuat).normalize();

        // Point velocity at contact
        const av = this.body.angvel();
        const rVec = worldAnchor.clone().sub(this.root.position);
        const pointVel = new THREE.Vector3(
          lv.x + (av.y * rVec.z - av.z * rVec.y),
          lv.y + (av.z * rVec.x - av.x * rVec.z),
          lv.z + (av.x * rVec.y - av.y * rVec.x)
        );

        // Drive force
        const maxSpd = this.spec.maxSpeed * this.turboMult;
        let driveMag = 0;
        if (input.throttle > 0 && forwardSpeed < maxSpd) {
          driveMag = input.throttle * this.spec.engineForce * this.turboMult * 0.25;
        } else if (input.throttle < 0 && forwardSpeed > -maxSpd * 0.45) {
          driveMag = input.throttle * this.spec.engineForce * 0.2;
        }
        if (input.brake) {
          driveMag -= Math.sign(forwardSpeed) * this.spec.engineForce * 0.35;
        }

        const driveImpulse = wFwd.clone().multiplyScalar(driveMag * dt);

        // Lateral tire friction
        const latSpeed = pointVel.dot(wRight);
        lateralSlide = Math.max(lateralSlide, Math.abs(latSpeed));
        const gripFactor = input.brake && !w.isFront ? 0.35 : this.spec.grip;
        const latImpulseMag = -latSpeed * (this.spec.mass * 0.25) * Math.min(1, gripFactor * 9 * dt);
        const latImpulse = wRight.clone().multiplyScalar(latImpulseMag);

        const totalImpulse = driveImpulse.add(latImpulse);
        this.body.applyImpulseAtPoint(
          { x: totalImpulse.x, y: totalImpulse.y, z: totalImpulse.z },
          { x: worldAnchor.x, y: worldAnchor.y, z: worldAnchor.z },
          true
        );

        // Position wheel mesh at ground contact
        const wheelPos = worldAnchor.clone().addScaledVector(rayDir, Math.max(0.05, distToGround - wheelR));
        w.steerGroup.position.copy(wheelPos);
      } else {
        w.grounded = false;
        w.compression = 0;
        const wheelPos = worldAnchor.clone().addScaledVector(rayDir, suspRest);
        w.steerGroup.position.copy(wheelPos);
      }

      w.steerGroup.quaternion.copy(quat).multiply(
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), w.steerAngle)
      );
      w.spinAngle += (forwardSpeed / Math.max(0.2, wheelR)) * dt;
      w.spinMesh.rotation.x = w.spinAngle;
    }

    this.isAirborne = groundedCount === 0;
    this.isSkidding = groundedCount > 0 && (lateralSlide > 6.2 || (input.brake && Math.abs(forwardSpeed) > 5));

    // Gentle airborne pitch/roll control so stunts feel fun
    if (this.isAirborne && (Math.abs(input.steer) > 0.05 || Math.abs(input.throttle) > 0.05)) {
      const airTorque = new THREE.Vector3()
        .addScaledVector(localRight, -input.throttle * this.spec.mass * 2.2 * dt)
        .addScaledVector(localUp, -input.steer * this.spec.mass * 1.4 * dt);
      this.body.applyTorqueImpulse({ x: airTorque.x, y: airTorque.y, z: airTorque.z }, true);
    }

    // Auto-upright nudge only if flipped upside down and stopped + pressing throttle
    if (localUp.y < -0.55 && Math.abs(forwardSpeed) < 2 && Math.abs(input.steer) > 0.5) {
      const flipImpulse = localForward.clone().multiplyScalar(input.steer * this.spec.mass * 3.5 * dt);
      this.body.applyTorqueImpulse({ x: flipImpulse.x, y: flipImpulse.y, z: flipImpulse.z }, true);
    }
  }

  getWorldState() {
    if (!this.body) return null;
    const t = this.body.translation();
    const r = this.body.rotation();
    return {
      pos: [t.x, t.y, t.z],
      quat: [r.x, r.y, r.z, r.w],
      wheels: this.wheels.map((w) => ({
        detached: w.detached,
        pos: [w.steerGroup.position.x, w.steerGroup.position.y, w.steerGroup.position.z],
        quat: [w.steerGroup.quaternion.x, w.steerGroup.quaternion.y, w.steerGroup.quaternion.z, w.steerGroup.quaternion.w],
        spin: w.spinAngle,
      })),
    };
  }

  applyReplayState(state) {
    if (!state) return;
    this.root.position.set(...state.pos);
    this.root.quaternion.set(...state.quat);
    state.wheels?.forEach((ws, idx) => {
      const w = this.wheels[idx];
      if (!w || ws.detached) return;
      w.steerGroup.position.set(...ws.pos);
      w.steerGroup.quaternion.set(...ws.quat);
      w.spinMesh.rotation.x = ws.spin;
    });
  }

  dispose() {
    this.scene.remove(this.root);
    this.wheels.forEach((w) => this.scene.remove(w.steerGroup));
    this.physics.removeBody(this.body);
    this.body = null;
  }
}
