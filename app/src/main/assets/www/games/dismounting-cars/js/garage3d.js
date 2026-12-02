import * as THREE from '../../../lib/three.module.js';
import { loadTexture } from '../../../assets/materials/assetLibrary.js';
import { createVehicleVisualGLB } from './vehicles.js';

export const GARAGE_PRESETS = {
  orbit: { yaw: 0.65, pitch: 0.28, dist: 5.8 },
  front: { yaw: 0.0, pitch: 0.16, dist: 5.4 },
  rear: { yaw: Math.PI, pitch: 0.18, dist: 5.4 },
  side: { yaw: Math.PI * 0.5, pitch: 0.14, dist: 6.0 },
  top: { yaw: 0.01, pitch: 1.32, dist: 6.6 },
};

export class GarageShowroom {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.root = new THREE.Group();
    this.turntable = new THREE.Group();
    this.root.add(this.turntable);

    this.vehicleModel = null;
    this.autoRotate = true;
    this.yaw = GARAGE_PRESETS.orbit.yaw;
    this.pitch = GARAGE_PRESETS.orbit.pitch;
    this.dist = GARAGE_PRESETS.orbit.dist;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.targetDist = this.dist;
    this.swapAnim = 1;
    this._loadToken = 0;

    this._buildShowroomEnvironment();
  }

  _buildShowroomEnvironment() {
    const floorTex = loadTexture('../../assets/textures/garage_floor.png', 10, 10);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(24, 48),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.24,
        metalness: 0.35,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.root.add(floor);

    // Raised Turntable Platform
    const stageBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 3.85, 0.24, 40),
      new THREE.MeshStandardMaterial({ color: 0x161f30, metalness: 0.72, roughness: 0.28 })
    );
    stageBase.position.y = 0.12;
    stageBase.receiveShadow = true;
    this.turntable.add(stageBase);

    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.62, 0.045, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f })
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = 0.24;
    this.turntable.add(glowRing);

    // Clean outer showroom wall (r=16m) + recessed outer pilasters (no inner pillars blocking camera!)
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
    const bayWall = new THREE.Mesh(
      new THREE.CylinderGeometry(16.5, 16.5, 11, 36, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, side: THREE.BackSide, roughness: 0.85 })
    );
    bayWall.position.y = 5.5;
    this.root.add(bayWall);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.6, 10, 0.6), pillarMat);
      col.position.set(Math.cos(a) * 15.9, 5, Math.sin(a) * 15.9);
      col.rotation.y = -a;
      this.root.add(col);
    }

    // Overhead Light Truss Ring
    const truss = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.11, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xf0f9ff })
    );
    truss.rotation.x = Math.PI / 2;
    truss.position.y = 5.8;
    this.root.add(truss);

    // Tool Cabinets in Background
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.45, roughness: 0.35 });
    [-3.6, 3.6].forEach((cx) => {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.35, 0.75), cabMat);
      cab.position.set(cx, 0.68, -9.8);
      cab.castShadow = true;
      this.root.add(cab);
    });

    // Bright Balanced Studio Lighting
    this.root.add(new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 1.25));

    const frontFill = new THREE.DirectionalLight(0xffffff, 1.15);
    frontFill.position.set(3.5, 5.5, 8.0);
    this.root.add(frontFill);

    const keySpot = new THREE.SpotLight(0xfff7ed, 95, 28, Math.PI / 3.5, 0.45, 1.1);
    keySpot.position.set(4.5, 8.5, 5.5);
    keySpot.castShadow = true;
    keySpot.shadow.mapSize.set(1024, 1024);
    this.root.add(keySpot);

    const rimLight = new THREE.PointLight(0x38bdf8, 36, 22);
    rimLight.position.set(-6.0, 3.8, -5.5);
    this.root.add(rimLight);

    const warmFill = new THREE.PointLight(0xff5a1f, 28, 20);
    warmFill.position.set(5.5, 2.5, -5.0);
    this.root.add(warmFill);
  }

  enter() {
    this.scene.background = new THREE.Color(0x090f1c);
    this.scene.fog = new THREE.Fog(0x090f1c, 12, 32);
    this.scene.add(this.root);
  }

  leave() {
    this.scene.remove(this.root);
  }

  async setVehicle(spec, customization, shadows = true) {
    const token = ++this._loadToken;
    const model = await createVehicleVisualGLB(spec, customization, shadows);
    if (token !== this._loadToken) return;

    if (this.vehicleModel) {
      this.turntable.remove(this.vehicleModel);
    }
    // Rest cleanly on top of turntable (y = 0.24 + wheel clearance)
    const box = new THREE.Box3().setFromObject(model);
    const minY = box.min.y;
    model.position.y = 0.24 - minY;
    this.turntable.add(model);
    this.vehicleModel = model;
    this.swapAnim = 0;
  }

  setPreset(presetId) {
    const p = GARAGE_PRESETS[presetId] || GARAGE_PRESETS.orbit;
    this.targetYaw = p.yaw;
    this.targetPitch = p.pitch;
    this.targetDist = p.dist;
    if (presetId !== 'orbit') this.autoRotate = false;
  }

  toggleAutoRotate() {
    this.autoRotate = !this.autoRotate;
    return this.autoRotate;
  }

  orbit(dx, dy) {
    this.autoRotate = false;
    this.targetYaw -= dx * 0.008;
    this.targetPitch = Math.max(0.06, Math.min(1.42, this.targetPitch + dy * 0.006));
  }

  zoom(delta) {
    this.targetDist = Math.max(3.6, Math.min(9.5, this.targetDist + delta));
  }

  update(dt) {
    if (this.autoRotate) {
      this.targetYaw += dt * 0.42;
    }
    const k = 1 - Math.exp(-9 * dt);
    this.yaw += (this.targetYaw - this.yaw) * k;
    this.pitch += (this.targetPitch - this.pitch) * k;
    this.dist += (this.targetDist - this.dist) * k;

    if (this.vehicleModel && this.swapAnim < 1) {
      this.swapAnim = Math.min(1, this.swapAnim + dt * 4.5);
      const s = 0.85 + 0.15 * Math.sin(this.swapAnim * Math.PI * 0.5);
      this.vehicleModel.scale.setScalar(s);
    }

    const cx = Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist;
    const cy = Math.sin(this.pitch) * this.dist + 0.9;
    const cz = Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist;
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(0, 0.85, 0);
  }
}
