import RAPIER from '../../../lib/rapier.mjs';

let rapierReady = false;

export async function ensureRapier() {
  if (!rapierReady) {
    await RAPIER.init();
    rapierReady = true;
  }
  return RAPIER;
}

export class PhysicsWorld {
  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -15.5, z: 0 });
    this.eventQueue = new RAPIER.EventQueue(true);
    this.bodyMeta = new Map(); // colliderHandle -> meta
    this.dynamicSyncList = []; // { body, mesh, onImpact }
    this.onCollision = null;
  }

  registerColliderMeta(collider, meta) {
    this.bodyMeta.set(collider.handle, meta);
  }

  getColliderMeta(handle) {
    return this.bodyMeta.get(handle);
  }

  createStaticBox(hx, hy, hz, pos, quat = { x: 0, y: 0, z: 0, w: 1 }, friction = 0.8, restitution = 0.15, tag = 'world') {
    const rbDesc = RAPIER.RigidBodyDesc.fixed()
      .setTranslation(pos.x, pos.y, pos.z)
      .setRotation(quat);
    const body = this.world.createRigidBody(rbDesc);
    const colDesc = RAPIER.ColliderDesc.cuboid(hx, hy, hz)
      .setFriction(friction)
      .setRestitution(restitution)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    const col = this.world.createCollider(colDesc, body);
    this.registerColliderMeta(col, { tag, body });
    return { body, col };
  }

  createDynamicBox(hx, hy, hz, pos, quat, mass, friction = 0.6, restitution = 0.35, mesh = null, tag = 'prop') {
    const rbDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setRotation(quat || { x: 0, y: 0, z: 0, w: 1 })
      .setLinearDamping(0.08)
      .setAngularDamping(0.15);
    const body = this.world.createRigidBody(rbDesc);
    const colDesc = RAPIER.ColliderDesc.cuboid(hx, hy, hz)
      .setMass(mass)
      .setFriction(friction)
      .setRestitution(restitution)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    const col = this.world.createCollider(colDesc, body);
    this.registerColliderMeta(col, { tag, body, mesh });
    if (mesh) {
      this.dynamicSyncList.push({ body, mesh, col });
    }
    return { body, col };
  }

  createKinematicBox(hx, hy, hz, pos, quat = { x: 0, y: 0, z: 0, w: 1 }, tag = 'kinematic') {
    const rbDesc = RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(pos.x, pos.y, pos.z)
      .setRotation(quat);
    const body = this.world.createRigidBody(rbDesc);
    const colDesc = RAPIER.ColliderDesc.cuboid(hx, hy, hz)
      .setFriction(0.6)
      .setRestitution(0.5)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    const col = this.world.createCollider(colDesc, body);
    this.registerColliderMeta(col, { tag, body });
    return { body, col };
  }

  removeBody(body) {
    if (!body) return;
    try {
      this.dynamicSyncList = this.dynamicSyncList.filter((item) => item.body !== body);
      this.world.removeRigidBody(body);
    } catch {}
  }

  step(dt) {
    const clamped = Math.min(0.04, Math.max(0.001, dt));
    this.world.timestep = clamped;
    this.world.step(this.eventQueue);

    if (this.onCollision) {
      this.eventQueue.drainCollisionEvents((h1, h2, started) => {
        if (!started) return;
        const m1 = this.bodyMeta.get(h1);
        const m2 = this.bodyMeta.get(h2);
        this.onCollision(h1, h2, m1, m2);
      });
    } else {
      this.eventQueue.drainCollisionEvents(() => {});
    }

    for (let i = 0; i < this.dynamicSyncList.length; i++) {
      const entry = this.dynamicSyncList[i];
      if (!entry.body || !entry.mesh) continue;
      const t = entry.body.translation();
      const r = entry.body.rotation();
      entry.mesh.position.set(t.x, t.y, t.z);
      entry.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  }

  dispose() {
    this.dynamicSyncList = [];
    this.bodyMeta.clear();
    try {
      this.eventQueue.free();
      this.world.free();
    } catch {}
  }
}
