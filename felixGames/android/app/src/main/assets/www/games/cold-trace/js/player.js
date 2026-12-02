import * as THREE from '../../../lib/three.module.js';

export class PlayerController {
  constructor(camera, scene) {
    this.camera = camera;
    this.scene = scene;
    this.position = new THREE.Vector3(0, 1.65, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.radius = 0.42;
    this.stamina = 100;
    this.flashlightOn = true;
    this.bobTimer = 0;

    this.inventory = [];
    this.docs = [];

    // Mounted Flashlight
    this.flashlight = new THREE.SpotLight(0xdbeafe, 8.5, 22, Math.PI / 5.5, 0.45, 1.4);
    this.flashTarget = new THREE.Object3D();
    this.scene.add(this.flashlight);
    this.scene.add(this.flashTarget);
    this.flashlight.target = this.flashTarget;
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    this.flashlight.visible = this.flashlightOn;
    return this.flashlightOn;
  }

  addItem(item) {
    if (!this.inventory.includes(item)) this.inventory.push(item);
  }

  hasItem(item) {
    return this.inventory.includes(item);
  }

  addDoc(docId) {
    if (!this.docs.includes(docId)) this.docs.push(docId);
  }

  syncCamera(moving, sprinting, dt) {
    if (moving) {
      this.bobTimer += dt * (sprinting ? 12 : 7.5);
    } else {
      this.bobTimer = 0;
    }
    const bobOffset = moving ? Math.sin(this.bobTimer) * (sprinting ? 0.055 : 0.032) : 0;

    this.camera.position.set(this.position.x, this.position.y + bobOffset, this.position.z);
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);

    // Update flashlight beam
    const fwd = new THREE.Vector3(0, 0, -1).applyEuler(euler);
    this.flashlight.position.copy(this.camera.position).add(new THREE.Vector3(0, -0.08, 0));
    this.flashTarget.position.copy(this.camera.position).addScaledVector(fwd, 5);
  }

  dispose() {
    this.scene.remove(this.flashlight);
    this.scene.remove(this.flashTarget);
  }
}
