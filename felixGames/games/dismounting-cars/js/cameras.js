import * as THREE from '../../../lib/three.module.js';

export const CAMERA_MODES = [
  { id: 'chase', label: 'Perseguição' },
  { id: 'hood', label: 'Capô / CockPit' },
  { id: 'orbit', label: 'Órbita Livre' },
  { id: 'ragdoll', label: 'Boneco Ragdoll' },
  { id: 'cinematic', label: 'Cinemática' },
];

export class CameraController {
  constructor(camera) {
    this.camera = camera;
    this.modeIndex = 0;
    this.orbitYaw = 0.6;
    this.orbitPitch = 0.35;
    this.orbitDist = 9.5;
    this.shake = 0;
    this.currentPos = new THREE.Vector3(0, 5, -10);
    this.currentLook = new THREE.Vector3(0, 1, 0);
  }

  get currentMode() {
    return CAMERA_MODES[this.modeIndex];
  }

  cycleMode() {
    this.modeIndex = (this.modeIndex + 1) % CAMERA_MODES.length;
    return this.currentMode;
  }

  setMode(id) {
    const idx = CAMERA_MODES.findIndex((m) => m.id === id);
    if (idx >= 0) this.modeIndex = idx;
  }

  reset(vehicleObj = null) {
    this.modeIndex = 0;
    this.shake = 0;
    if (vehicleObj) {
      const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(vehicleObj.quaternion);
      const flatFwd = new THREE.Vector3(forward.x, 0, forward.z);
      if (flatFwd.lengthSq() < 0.001) flatFwd.set(0, 0, 1);
      flatFwd.normalize();
      this.currentPos.copy(vehicleObj.position).addScaledVector(flatFwd, -7.4).add(new THREE.Vector3(0, 3.2, 0));
      this.currentLook.copy(vehicleObj.position).addScaledVector(flatFwd, 4.2).add(new THREE.Vector3(0, 0.9, 0));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLook);
    }
  }

  addShake(amount) {
    this.shake = Math.min(1.6, this.shake + amount);
  }

  addOrbitDelta(dx, dy) {
    this.orbitYaw -= dx * 0.006;
    this.orbitPitch = Math.max(-0.15, Math.min(1.25, this.orbitPitch + dy * 0.005));
  }

  update(dt, vehicleObj, ragdollTarget, speed = 0) {
    if (!vehicleObj) return;
    const mode = this.currentMode.id;
    const vPos = vehicleObj.position;
    const vQuat = vehicleObj.quaternion;

    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(vQuat).normalize();
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(vQuat).normalize();

    let desiredPos = new THREE.Vector3();
    let desiredLook = new THREE.Vector3();

    if (mode === 'hood') {
      desiredPos.copy(vPos).addScaledVector(forward, 0.9).addScaledVector(up, 1.35);
      desiredLook.copy(vPos).addScaledVector(forward, 14).addScaledVector(up, 0.9);
      this.currentPos.lerp(desiredPos, 1 - Math.exp(-22 * dt));
      this.currentLook.lerp(desiredLook, 1 - Math.exp(-22 * dt));
    } else if (mode === 'orbit') {
      const target = ragdollTarget && this.modeIndex === 3 ? ragdollTarget : vPos;
      const cx = Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
      const cy = Math.sin(this.orbitPitch) * this.orbitDist + 1.4;
      const cz = Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
      desiredPos.set(target.x + cx, Math.max(0.6, target.y + cy), target.z + cz);
      desiredLook.copy(target).add(new THREE.Vector3(0, 0.8, 0));
      this.currentPos.lerp(desiredPos, 1 - Math.exp(-10 * dt));
      this.currentLook.lerp(desiredLook, 1 - Math.exp(-12 * dt));
    } else if (mode === 'ragdoll' && ragdollTarget) {
      const t = performance.now() * 0.0005;
      desiredPos.set(ragdollTarget.x + Math.sin(t) * 5.2, Math.max(1.2, ragdollTarget.y + 2.6), ragdollTarget.z + Math.cos(t) * 5.2);
      desiredLook.copy(ragdollTarget);
      this.currentPos.lerp(desiredPos, 1 - Math.exp(-7 * dt));
      this.currentLook.lerp(desiredLook, 1 - Math.exp(-10 * dt));
    } else if (mode === 'cinematic') {
      const target = ragdollTarget || vPos;
      const angle = performance.now() * 0.00035;
      desiredPos.set(target.x + Math.cos(angle) * 11, Math.max(2.2, target.y + 4.2), target.z + Math.sin(angle) * 11);
      desiredLook.copy(target).add(new THREE.Vector3(0, 0.7, 0));
      this.currentPos.lerp(desiredPos, 1 - Math.exp(-5 * dt));
      this.currentLook.lerp(desiredLook, 1 - Math.exp(-8 * dt));
    } else {
      // Chase cam
      const flatFwd = new THREE.Vector3(forward.x, 0, forward.z);
      if (flatFwd.lengthSq() < 0.001) flatFwd.set(0, 0, 1);
      flatFwd.normalize();
      const dist = 7.4 + Math.min(3.5, Math.abs(speed) * 0.04);
      desiredPos.copy(vPos).addScaledVector(flatFwd, -dist).add(new THREE.Vector3(0, 3.2, 0));
      desiredPos.y = Math.max(1.1, desiredPos.y);
      desiredLook.copy(vPos).addScaledVector(flatFwd, 4.2).add(new THREE.Vector3(0, 0.9, 0));
      this.currentPos.lerp(desiredPos, 1 - Math.exp(-8.5 * dt));
      this.currentLook.lerp(desiredLook, 1 - Math.exp(-11 * dt));
    }

    this.camera.position.copy(this.currentPos);
    if (this.shake > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.45;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.45;
      this.shake = Math.max(0, this.shake - dt * 3.8);
    }
    this.camera.lookAt(this.currentLook);
  }
}
