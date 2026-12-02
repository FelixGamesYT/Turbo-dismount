import * as THREE from '../../../lib/three.module.js';
import RAPIER from '../../../lib/rapier.mjs';

export class CrashDummy {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.dismounted = false;
    this.parts = []; // { name, mesh, body, halfSize, offset }
    this.joints = [];
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this._buildMeshes();
  }

  _buildMeshes() {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.08 });
    const jointMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const markMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });

    const mkBox = (name, w, h, d, mat, pos) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.castShadow = true;
      mesh.position.set(...pos);
      this.group.add(mesh);
      return { name, mesh, half: [w * 0.5, h * 0.5, d * 0.5], localOffset: new THREE.Vector3(...pos) };
    };

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), whiteMat);
    head.castShadow = true;
    head.position.set(0, 0.72, 0);
    // Cartoon crash test visor band
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.14), markMat);
    visor.position.set(0, 0.02, 0.1);
    head.add(visor);
    this.group.add(head);

    this.parts = [
      { name: 'head', mesh: head, half: [0.16, 0.16, 0.16], localOffset: new THREE.Vector3(0, 0.72, 0), isSphere: true, mass: 4.5 },
      { ...mkBox('torso', 0.36, 0.42, 0.2, whiteMat, [0, 0.36, 0]), mass: 14 },
      { ...mkBox('hips', 0.32, 0.18, 0.2, jointMat, [0, 0.06, 0]), mass: 10 },

      { ...mkBox('upperArmL', 0.1, 0.24, 0.1, whiteMat, [-0.26, 0.44, 0]), mass: 2.2 },
      { ...mkBox('forearmL', 0.09, 0.22, 0.09, jointMat, [-0.26, 0.2, 0.06]), mass: 1.8 },
      { ...mkBox('handL', 0.09, 0.09, 0.09, markMat, [-0.26, 0.06, 0.1]), mass: 0.9 },

      { ...mkBox('upperArmR', 0.1, 0.24, 0.1, whiteMat, [0.26, 0.44, 0]), mass: 2.2 },
      { ...mkBox('forearmR', 0.09, 0.22, 0.09, jointMat, [0.26, 0.2, 0.06]), mass: 1.8 },
      { ...mkBox('handR', 0.09, 0.09, 0.09, markMat, [0.26, 0.06, 0.1]), mass: 0.9 },

      { ...mkBox('thighL', 0.13, 0.28, 0.13, whiteMat, [-0.11, -0.15, 0.08]), mass: 4.0 },
      { ...mkBox('shinL', 0.11, 0.28, 0.11, jointMat, [-0.11, -0.41, 0.14]), mass: 3.2 },
      { ...mkBox('footL', 0.12, 0.08, 0.19, markMat, [-0.11, -0.57, 0.18]), mass: 1.2 },

      { ...mkBox('thighR', 0.13, 0.28, 0.13, whiteMat, [0.11, -0.15, 0.08]), mass: 4.0 },
      { ...mkBox('shinR', 0.11, 0.28, 0.11, jointMat, [0.11, -0.41, 0.14]), mass: 3.2 },
      { ...mkBox('footR', 0.12, 0.08, 0.19, markMat, [0.11, -0.57, 0.18]), mass: 1.2 },
    ];
  }

  updateSeated(vehicle) {
    if (this.dismounted || !vehicle) return;
    const vQuat = vehicle.root.quaternion;
    this.group.position.copy(vehicle.seatWorldPos);
    this.group.quaternion.copy(vQuat);
  }

  dismount(vehicle, ejectImpulse = new THREE.Vector3(0, 7.5, 4)) {
    if (this.dismounted) return;
    this.dismounted = true;

    const baseVel = vehicle?.body ? vehicle.body.linvel() : { x: 0, y: 0, z: 0 };
    const basePos = this.group.position.clone();
    const baseQuat = this.group.quaternion.clone();

    // Detach all parts into world space and create Rapier dynamic bodies
    const mapByName = {};
    this.parts.forEach((p) => {
      const worldPos = p.localOffset.clone().applyQuaternion(baseQuat).add(basePos);
      this.scene.add(p.mesh);
      p.mesh.position.copy(worldPos);
      p.mesh.quaternion.copy(baseQuat);

      const rbDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(worldPos.x, worldPos.y, worldPos.z)
        .setRotation({ x: baseQuat.x, y: baseQuat.y, z: baseQuat.z, w: baseQuat.w })
        .setLinearDamping(0.08)
        .setAngularDamping(0.22);
      const body = this.physics.world.createRigidBody(rbDesc);

      const colDesc = (p.isSphere
        ? RAPIER.ColliderDesc.ball(p.half[0])
        : RAPIER.ColliderDesc.cuboid(p.half[0], p.half[1], p.half[2])
      )
        .setMass(p.mass)
        .setFriction(0.55)
        .setRestitution(0.45)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

      const col = this.physics.world.createCollider(colDesc, body);
      this.physics.registerColliderMeta(col, { tag: 'ragdoll', partName: p.name, body });

      body.setLinvel(
        {
          x: baseVel.x + ejectImpulse.x + (Math.random() - 0.5) * 2.5,
          y: baseVel.y + ejectImpulse.y + Math.random() * 2.5,
          z: baseVel.z + ejectImpulse.z + (Math.random() - 0.5) * 2.5,
        },
        true
      );
      body.setAngvel(
        { x: (Math.random() - 0.5) * 8, y: (Math.random() - 0.5) * 8, z: (Math.random() - 0.5) * 8 },
        true
      );

      p.body = body;
      this.physics.dynamicSyncList.push({ body, mesh: p.mesh, col });
      mapByName[p.name] = p;
    });

    // Connect anatomical spherical joints
    const link = (aName, bName, anchorA, anchorB) => {
      const a = mapByName[aName];
      const b = mapByName[bName];
      if (!a?.body || !b?.body) return;
      const jd = RAPIER.JointData.spherical(anchorA, anchorB);
      const j = this.physics.world.createImpulseJoint(jd, a.body, b.body, true);
      this.joints.push(j);
    };

    link('torso', 'head', { x: 0, y: 0.24, z: 0 }, { x: 0, y: -0.14, z: 0 });
    link('torso', 'hips', { x: 0, y: -0.22, z: 0 }, { x: 0, y: 0.1, z: 0 });
    link('torso', 'upperArmL', { x: -0.2, y: 0.16, z: 0 }, { x: 0, y: 0.12, z: 0 });
    link('upperArmL', 'forearmL', { x: 0, y: -0.13, z: 0 }, { x: 0, y: 0.11, z: 0 });
    link('forearmL', 'handL', { x: 0, y: -0.12, z: 0 }, { x: 0, y: 0.05, z: 0 });
    link('torso', 'upperArmR', { x: 0.2, y: 0.16, z: 0 }, { x: 0, y: 0.12, z: 0 });
    link('upperArmR', 'forearmR', { x: 0, y: -0.13, z: 0 }, { x: 0, y: 0.11, z: 0 });
    link('forearmR', 'handR', { x: 0, y: -0.12, z: 0 }, { x: 0, y: 0.05, z: 0 });
    link('hips', 'thighL', { x: -0.11, y: -0.09, z: 0 }, { x: 0, y: 0.14, z: 0 });
    link('thighL', 'shinL', { x: 0, y: -0.15, z: 0 }, { x: 0, y: 0.14, z: 0 });
    link('shinL', 'footL', { x: 0, y: -0.15, z: 0 }, { x: 0, y: 0.05, z: -0.05 });
    link('hips', 'thighR', { x: 0.11, y: -0.09, z: 0 }, { x: 0, y: 0.14, z: 0 });
    link('thighR', 'shinR', { x: 0, y: -0.15, z: 0 }, { x: 0, y: 0.14, z: 0 });
    link('shinR', 'footR', { x: 0, y: -0.15, z: 0 }, { x: 0, y: 0.05, z: -0.05 });
  }

  getTargetPosition() {
    if (!this.dismounted) return this.group.position.clone();
    const torso = this.parts.find((p) => p.name === 'torso');
    return torso ? torso.mesh.position.clone() : new THREE.Vector3();
  }

  getSpeed() {
    if (!this.dismounted) return 0;
    const torso = this.parts.find((p) => p.name === 'torso');
    if (!torso?.body) return 0;
    const v = torso.body.linvel();
    return Math.hypot(v.x, v.y, v.z);
  }

  getWorldState() {
    if (!this.dismounted) {
      return {
        dismounted: false,
        pos: [this.group.position.x, this.group.position.y, this.group.position.z],
        quat: [this.group.quaternion.x, this.group.quaternion.y, this.group.quaternion.z, this.group.quaternion.w],
      };
    }
    return {
      dismounted: true,
      parts: this.parts.map((p) => ({
        pos: [p.mesh.position.x, p.mesh.position.y, p.mesh.position.z],
        quat: [p.mesh.quaternion.x, p.mesh.quaternion.y, p.mesh.quaternion.z, p.mesh.quaternion.w],
      })),
    };
  }

  applyReplayState(state) {
    if (!state) return;
    if (!state.dismounted) {
      this.group.visible = true;
      this.group.position.set(...state.pos);
      this.group.quaternion.set(...state.quat);
    } else if (state.parts) {
      state.parts.forEach((ps, idx) => {
        const p = this.parts[idx];
        if (!p) return;
        this.scene.add(p.mesh);
        p.mesh.position.set(...ps.pos);
        p.mesh.quaternion.set(...ps.quat);
      });
    }
  }

  dispose() {
    this.parts.forEach((p) => {
      if (p.body) this.physics.removeBody(p.body);
      this.scene.remove(p.mesh);
    });
    this.scene.remove(this.group);
    this.parts = [];
    this.joints = [];
  }
}
