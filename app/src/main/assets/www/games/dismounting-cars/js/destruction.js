import * as THREE from '../../../lib/three.module.js';

export class DestructionSystem {
  constructor(scene, physics, maxParticles = 110) {
    this.scene = scene;
    this.physics = physics;
    this.maxParticles = maxParticles;
    this.particles = [];
    this.detachedBodies = [];

    this._sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
    this._glassGeo = new THREE.TetrahedronGeometry(0.14);
    this._smokeGeo = new THREE.SphereGeometry(0.28, 7, 7);
    this._sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    this._glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.72,
      roughness: 0.1,
    });
    this._smokeMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.48,
    });
  }

  setMaxParticles(n) {
    this.maxParticles = n;
  }

  dentChassis(vehicle, worldPoint, impactDir, intensity) {
    if (!vehicle) return false;
    return vehicle.applyDent(worldPoint, impactDir, intensity);
  }

  detachPart(vehicle, key, impulseScale = 1) {
    const part = vehicle?.detachables?.[key];
    if (!part || part.detached) return false;
    part.detached = true;

    const worldPos = new THREE.Vector3();
    const worldQuat = new THREE.Quaternion();
    part.mesh.getWorldPosition(worldPos);
    part.mesh.getWorldQuaternion(worldQuat);

    part.mesh.parent?.remove(part.mesh);
    this.scene.add(part.mesh);
    part.mesh.position.copy(worldPos);
    part.mesh.quaternion.copy(worldQuat);

    const [hx, hy, hz] = part.halfExtents;
    const { body } = this.physics.createDynamicBox(
      hx,
      hy,
      hz,
      worldPos,
      worldQuat,
      part.mass,
      0.55,
      0.42,
      part.mesh,
      'detached_part'
    );

    const vVel = vehicle.body.linvel();
    body.setLinvel(
      {
        x: vVel.x + (Math.random() - 0.5) * 7 * impulseScale,
        y: vVel.y + (3.5 + Math.random() * 4.5) * impulseScale,
        z: vVel.z + (Math.random() - 0.5) * 7 * impulseScale,
      },
      true
    );
    body.setAngvel(
      {
        x: (Math.random() - 0.5) * 10,
        y: (Math.random() - 0.5) * 10,
        z: (Math.random() - 0.5) * 10,
      },
      true
    );
    this.detachedBodies.push({ body, mesh: part.mesh });
    return true;
  }

  detachWheel(vehicle, wheelIndex) {
    const w = vehicle?.wheels?.[wheelIndex];
    if (!w || w.detached) return false;
    w.detached = true;

    const worldPos = w.steerGroup.position.clone();
    const worldQuat = w.steerGroup.quaternion.clone();

    w.steerGroup.remove(w.spinMesh);
    this.scene.add(w.spinMesh);
    w.spinMesh.position.copy(worldPos);
    w.spinMesh.quaternion.copy(worldQuat);

    const r = vehicle.spec.wheelRadius;
    const width = vehicle.spec.wheelWidth;
    const { body } = this.physics.createDynamicBox(
      width * 0.5,
      r,
      r,
      worldPos,
      worldQuat,
      18,
      0.7,
      0.55,
      w.spinMesh,
      'detached_wheel'
    );

    const vVel = vehicle.body.linvel();
    body.setLinvel(
      {
        x: vVel.x + w.side * (4 + Math.random() * 4),
        y: vVel.y + 4.5 + Math.random() * 3,
        z: vVel.z + (Math.random() - 0.5) * 5,
      },
      true
    );
    body.setAngvel({ x: 8, y: (Math.random() - 0.5) * 6, z: w.side * 6 }, true);
    this.detachedBodies.push({ body, mesh: w.spinMesh });
    return true;
  }

  shatterWindshield(vehicle) {
    if (!vehicle || vehicle.windshieldBroken || !vehicle.windshieldMesh) return false;
    vehicle.windshieldBroken = true;
    const pos = new THREE.Vector3();
    vehicle.windshieldMesh.getWorldPosition(pos);
    vehicle.windshieldMesh.visible = false;
    this.spawnBurst(pos, 'glass', 18);
    return true;
  }

  spawnBurst(origin, type = 'spark', count = 10) {
    const allowed = Math.max(0, this.maxParticles - this.particles.length);
    const n = Math.min(count, allowed);
    for (let i = 0; i < n; i++) {
      let geo = this._sparkGeo;
      let mat = this._sparkMat;
      let life = 0.65;
      let speed = 9;
      let gravity = -16;

      if (type === 'glass') {
        geo = this._glassGeo;
        mat = this._glassMat;
        life = 1.25;
        speed = 7.5;
      } else if (type === 'smoke') {
        geo = this._smokeGeo;
        mat = this._smokeMat.clone();
        life = 1.1;
        speed = 2.2;
        gravity = 2.5;
      }

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.4,
        origin.y + (Math.random() - 0.5) * 0.4,
        origin.z + (Math.random() - 0.5) * 0.4
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed,
          Math.random() * speed * 0.8 + 1.2,
          (Math.random() - 0.5) * speed
        ),
        rotVel: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
        life,
        maxLife: life,
        gravity,
        isSmoke: type === 'smoke',
      });
    }
  }

  update(dt, vehicle) {
    if (vehicle && vehicle.engineDamage > 0.45 && Math.random() < dt * 10) {
      const hoodPos = new THREE.Vector3(0, 0.7, vehicle.spec.size[2] * 0.3)
        .applyQuaternion(vehicle.root.quaternion)
        .add(vehicle.root.position);
      this.spawnBurst(hoodPos, 'smoke', 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        if (p.isSmoke) p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.08) {
        p.mesh.position.y = 0.08;
        p.vel.y *= -0.45;
        p.vel.x *= 0.8;
        p.vel.z *= 0.8;
      }
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      if (p.isSmoke) {
        const ratio = p.life / p.maxLife;
        p.mesh.scale.setScalar(1 + (1 - ratio) * 2.1);
        p.mesh.material.opacity = ratio * 0.42;
      }
    }
  }

  dispose() {
    this.particles.forEach((p) => {
      this.scene.remove(p.mesh);
      if (p.isSmoke) p.mesh.material.dispose();
    });
    this.particles = [];
    this.detachedBodies.forEach((d) => {
      this.scene.remove(d.mesh);
      this.physics.removeBody(d.body);
    });
    this.detachedBodies = [];
  }
}
