import * as THREE from '../../lib/three.module.js';
import { GLTFLoader } from '../../lib/GLTFLoader.js';
import { RoomEnvironment } from '../../lib/RoomEnvironment.js';

const loader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();

const glbCache = new Map();
const texCache = new Map();

export function resolveAssetBase(depthToFelixRoot = '../../..') {
  return `${depthToFelixRoot}/assets`;
}

export async function loadGLB(url) {
  if (glbCache.has(url)) {
    return glbCache.get(url);
  }
  const promise = new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => reject(err)
    );
  });
  glbCache.set(url, promise);
  return promise;
}

export async function cloneGLB(url, castShadow = true, receiveShadow = true) {
  const template = await loadGLB(url);
  const clone = template.clone(true);
  clone.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = castShadow;
      obj.receiveShadow = receiveShadow;
      if (obj.geometry) {
        // Clone geometry only on deformable meshes later; shared geometry keeps Moto G06 memory low
      }
    }
  });
  return clone;
}

export function loadTexture(url, repeatX = 1, repeatY = 1) {
  const key = `${url}_${repeatX}_${repeatY}`;
  if (texCache.has(key)) return texCache.get(key);
  const tex = texLoader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function applyIBL(renderer, scene, intensity = 0.75) {
  if (!renderer || !scene) return null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = intensity;
    }
    pmrem.dispose();
    return envTex;
  } catch {
    return null;
  }
}

export function applyVehicleCustomization(vehicleRoot, paintColorHex, rimColorHex = '#e2e8f0') {
  if (!vehicleRoot) return;
  const paintCol = new THREE.Color(paintColorHex || '#ff5a1f');
  const rimCol = new THREE.Color(rimColorHex || '#e2e8f0');

  vehicleRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    // Clone material per instance so garage & gameplay color swaps don't collide
    if (!obj.userData._matCloned) {
      obj.material = obj.material.clone();
      obj.userData._matCloned = true;
    }
    const mName = obj.material.name || '';
    if (mName === 'paint_body') {
      obj.material.color.copy(paintCol);
      obj.material.metalness = 0.58;
      obj.material.roughness = 0.24;
    } else if (mName === 'rim_alloy') {
      obj.material.color.copy(rimCol);
      obj.material.metalness = 0.85;
      obj.material.roughness = 0.2;
    }
  });
}

export function prepareDeformableChassis(chassisMesh) {
  if (!chassisMesh || !chassisMesh.geometry) return;
  chassisMesh.geometry = chassisMesh.geometry.clone();
  const posAttr = chassisMesh.geometry.attributes.position;
  chassisMesh.userData._origPositions = new Float32Array(posAttr.array);
}

export function deformMeshAtLocalPoint(chassisMesh, localPoint, localDir, intensity = 0.6) {
  if (!chassisMesh || !chassisMesh.geometry) return false;
  const posAttr = chassisMesh.geometry.attributes.position;
  if (!posAttr) return false;

  const radius = 0.85 + intensity * 0.55;
  const radiusSq = radius * radius;
  const maxDent = Math.min(0.32, 0.08 + intensity * 0.19);
  const orig = chassisMesh.userData._origPositions;
  let modified = false;

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);

    const dx = vx - localPoint.x;
    const dy = vy - localPoint.y;
    const dz = vz - localPoint.z;
    const distSq = dx * dx + dy * dy + dz * dz;

    if (distSq < radiusSq) {
      const falloff = 1 - Math.sqrt(distSq) / radius;
      const amt = falloff * falloff * maxDent;
      // Push inward along impact direction + slight upward buckle
      let nx = vx + localDir.x * amt;
      let ny = vy + (localDir.y * amt + amt * 0.16);
      let nz = vz + localDir.z * amt;

      // Clamp total displacement from original vertex so mesh never inverts wildly
      if (orig) {
        const ox = orig[i * 3];
        const oy = orig[i * 3 + 1];
        const oz = orig[i * 3 + 2];
        const totX = nx - ox;
        const totY = ny - oy;
        const totZ = nz - oz;
        const totLen = Math.hypot(totX, totY, totZ);
        if (totLen > 0.36) {
          const s = 0.36 / totLen;
          nx = ox + totX * s;
          ny = oy + totY * s;
          nz = oz + totZ * s;
        }
      }
      posAttr.setXYZ(i, nx, ny, nz);
      modified = true;
    }
  }

  if (modified) {
    posAttr.needsUpdate = true;
    chassisMesh.geometry.computeVertexNormals();
  }
  return modified;
}

export async function preloadAllAssets(base = '../../assets') {
  const urls = [
    `${base}/models/vehicles/compact.glb`,
    `${base}/models/vehicles/sedan.glb`,
    `${base}/models/vehicles/sports.glb`,
    `${base}/models/vehicles/vintage.glb`,
    `${base}/models/vehicles/pickup.glb`,
    `${base}/models/vehicles/truck.glb`,
    `${base}/models/vehicles/buggy.glb`,
    `${base}/models/vehicles/race.glb`,
    `${base}/models/characters/crash_dummy.glb`,
    `${base}/models/props/ramp_stunt.glb`,
    `${base}/models/props/barrel_hazard.glb`,
    `${base}/models/props/crate_wood.glb`,
    `${base}/models/props/barrier_jersey.glb`,
    `${base}/models/props/sweeper_rig.glb`,
  ];
  await Promise.allSettled(urls.map((u) => loadGLB(u)));
}
