import * as THREE from '../../../lib/three.module.js';
import { getMapSpec, MapBuilder } from './maps.js';
import { getGraphicsProfile } from '../../../shared/settings.js';

export class MapPreview3D {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.mapBuilder = null;
    this.currentMapId = null;

    this.yaw = 0.7;
    this.pitch = 0.35;
    this.dist = 48;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.targetDist = this.dist;
    this.lookTarget = new THREE.Vector3(0, 3, 12);
    this.targetLook = new THREE.Vector3(0, 3, 12);
    this.cinematicMode = false;
    this._loadToken = 0;
  }

  async loadMap(mapId) {
    const token = ++this._loadToken;
    this.clear();

    const profile = getGraphicsProfile();
    const builder = new MapBuilder(this.scene, null);
    await builder.build(mapId, profile.shadows, profile.drawDistance);
    if (token !== this._loadToken) {
      builder.dispose();
      return;
    }

    this.mapBuilder = builder;
    this.currentMapId = mapId;
    this.applyPreset('default', true);
  }

  applyPreset(presetName = 'default', instant = false) {
    const spec = getMapSpec(this.currentMapId || 'city');
    const preset = spec.presets?.[presetName] || spec.presets.default;
    this.cinematicMode = presetName === 'cinematic';

    const p = new THREE.Vector3(...preset.pos);
    const l = new THREE.Vector3(...preset.look);
    const offset = p.clone().sub(l);
    const dist = offset.length();
    const pitch = Math.asin(Math.max(-0.98, Math.min(0.98, offset.y / Math.max(1, dist))));
    const yaw = Math.atan2(offset.x, offset.z);

    this.targetLook.copy(l);
    this.targetDist = dist;
    this.targetPitch = Math.max(0.08, Math.min(1.42, pitch));
    this.targetYaw = yaw;

    if (instant) {
      this.lookTarget.copy(l);
      this.dist = this.targetDist;
      this.pitch = this.targetPitch;
      this.yaw = this.targetYaw;
    }
  }

  orbit(dx, dy) {
    this.cinematicMode = false;
    this.targetYaw -= dx * 0.0065;
    this.targetPitch = Math.max(0.08, Math.min(1.42, this.targetPitch + dy * 0.0055));
  }

  zoom(delta) {
    this.targetDist = Math.max(16, Math.min(95, this.targetDist + delta));
  }

  update(dt) {
    if (this.cinematicMode) {
      this.targetYaw += dt * 0.22;
    }
    const k = 1 - Math.exp(-7.5 * dt);
    this.yaw += (this.targetYaw - this.yaw) * k;
    this.pitch += (this.targetPitch - this.pitch) * k;
    this.dist += (this.targetDist - this.dist) * k;
    this.lookTarget.lerp(this.targetLook, k);

    const cx = Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist;
    const cy = Math.sin(this.pitch) * this.dist;
    const cz = Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist;
    this.camera.position.set(this.lookTarget.x + cx, Math.max(2, this.lookTarget.y + cy), this.lookTarget.z + cz);
    this.camera.lookAt(this.lookTarget);

    this.mapBuilder?.update(dt, null, this.camera);
  }

  clear() {
    this.mapBuilder?.dispose();
    this.mapBuilder = null;
  }
}
