import * as THREE from '../../../lib/three.module.js';
import RAPIER from '../../../lib/rapier.mjs';
import { cloneGLB } from '../../../assets/materials/assetLibrary.js';

const PART_SPECS = [
  { name: 'head', half: [0.16, 0.16, 0.16], isSphere: true, mass: 4.5 },
  { name: 'torso', half: [0.18, 0.21, 0.11], mass: 14 },
  { name: 'hips', half: [0.16, 0.09, 0.1], mass: 10 },
  { name: 'upperArmL', half: [0.055, 0.12, 0.055], mass: 2.2 },
  { name: 'forearmL', half: [0.05, 0.11, 0.05], mass: 1.8 },
  { name: 'handL', half: [0.055, 0.055, 0.055], isSphere: true, mass: 0.9 },
  { name: 'upperArmR', half: [0.055, 0.12, 0.055], mass: 2.2 },
  { name: 'forearmR', half: [0.05, 0.11, 0.05], mass: 1.8 },
  { name: 'handR', half: [0.055, 0.055, 0.055], isSphere: true, mass: 0.9 },
  { name: 'thighL', half: [0.07, 0.14, 0.07], mass: 4.0 },
  { name: 'shinL', half: [0.06, 0.14, 0.06], mass: 3.2 },
  { name: 'footL', half: [0.06, 0.05, 0.095], mass: 1.2 },
  { name: 'thighR', half: [0.07, 0.14, 0.07], mass: 4.0 },
  { name: 'shinR', half: [0.06, 0.14, 0.06], mass: 3.2 },
  { name: 'footR', half: [0.06, 0.05, 0.095], mass: 1.2 },
];

export class CrashDummy {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.dismounted = false;
    this.parts = [];
    this.joints = [];
    this.group = new THREE.Group();
    this.scene.add(this.group);
  }

  async loadModel(shadows = true) {
    const glb = await cloneGLB('../../assets/models/characters/crash_dummy.glb', shadows, shadows);
    PART_SPECS.forEach((spec) => {
      const mesh = glb.getObjectByName(spec.name);
      if (!mesh) return;
      mesh.parent?.remove(mesh);
      this.group.add(mesh);
      this.parts.push({
        ...spec,
        mesh,
        localOffset: mesh.position.clone(),
        body: null,
      });
    });
  }

  updateSeated(vehicle) {
    if (this.dismounted || !vehicle) return;
    this.group.position.copy(vehicle.seatWorldPos);
    this.group.quaternion.copy(vehicle.root.quaternion);
  }

  dismount(vehicle, ejectImpulse = new THREE.Vector3(0, 7.5, 4)) {
    if (this.dismounted) return;
    this.dismounted = true;

    const baseVel = vehicle?.body ? vehicle.body.linvel() : { x: 0, y: 0, z: 0 };
    const basePos = this.group.position.clone();
    const baseQuat = this.group.quaternion.clone();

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
