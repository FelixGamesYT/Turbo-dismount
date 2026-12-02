import * as THREE from '../../../lib/three.module.js';

export const GAME_MODES = [
  {
    id: 'destruction',
    name: 'DESTRUCTION',
    desc: 'Cause o máximo de destruição, amassados e ejeções em 45 segundos!',
    duration: 45,
  },
  {
    id: 'challenge',
    name: 'CHALLENGE',
    desc: 'Alcance a meta de 8.000 pontos em 60 segundos!',
    duration: 60,
    targetScore: 8000,
  },
  {
    id: 'race',
    name: 'RACE',
    desc: 'Passe pelos 7 checkpoints no menor tempo possível!',
    duration: 90,
  },
  {
    id: 'sandbox',
    name: 'SANDBOX',
    desc: 'Teste livre com criação de obstáculos extras e zero limites.',
    duration: 0,
  },
  {
    id: 'free',
    name: 'FREE MODE',
    desc: 'Direção aberta sem tempo para manobras, câmera lenta e replay.',
    duration: 0,
  },
];

export function getModeSpec(id) {
  return GAME_MODES.find((m) => m.id === id) || GAME_MODES[0];
}

export class GameplaySession {
  constructor(deps) {
    this.vehicle = deps.vehicle;
    this.dummy = deps.dummy;
    this.destruction = deps.destruction;
    this.scorer = deps.scorer;
    this.audio = deps.audio;
    this.cameraCtrl = deps.cameraCtrl;
    this.mapBuilder = deps.mapBuilder;
    this.mode = getModeSpec(deps.modeId);
    this.onFinish = deps.onFinish;
    this.onHudPulse = deps.onHudPulse;
    this.onVibrate = deps.onVibrate;

    this.timeLeft = this.mode.duration;
    this.elapsed = 0;
    this.checkpointIndex = 0;
    this.finished = false;
    this.lastSpeed = 0;
    this.lastVelVec = new THREE.Vector3();
    this.impactCooldown = 0;

    if (this.mode.id === 'race') {
      this.mapBuilder.setCheckpointsVisible(true, 0);
    } else {
      this.mapBuilder.setCheckpointsVisible(false);
    }
  }

  handleImpact(intensity, contactPos, impactDir) {
    if (this.impactCooldown > 0 || intensity < 0.25) return;
    this.impactCooldown = 0.2;

    this.scorer.impacts++;
    this.audio.playImpact(intensity);
    this.cameraCtrl.addShake(intensity * 0.9);
    this.onVibrate?.(Math.round(20 + intensity * 75));

    const pts = Math.round(intensity * 900);
    this.scorer.addEvent('IMPACTO!', pts, '#fb923c');
    this.destruction.spawnBurst(contactPos, 'spark', Math.round(6 + intensity * 12));

    // Real-time mesh deformation dent at collision point!
    const dir = impactDir || new THREE.Vector3(0, 0, -1).applyQuaternion(this.vehicle.root.quaternion);
    if (this.destruction.dentChassis(this.vehicle, contactPos, dir, intensity)) {
      this.scorer.addEvent('LATARIA AMASSADA!', Math.round(250 * intensity), '#f97316');
    }

    this.vehicle.engineDamage = Math.min(1, this.vehicle.engineDamage + intensity * 0.28);

    if (intensity > 0.42) {
      const candidates = ['frontBumper', 'rearBumper', 'hood', 'leftDoor', 'rightDoor'];
      const avail = candidates.filter((k) => this.vehicle.detachables[k] && !this.vehicle.detachables[k].detached);
      if (avail.length > 0) {
        const pick = avail[Math.floor(Math.random() * avail.length)];
        if (this.destruction.detachPart(this.vehicle, pick, intensity)) {
          this.scorer.partsDetached++;
          this.scorer.addEvent('PEÇA SOLTA!', 650, '#facc15');
        }
      }
    }

    if (intensity > 0.62 && !this.vehicle.windshieldBroken) {
      if (this.destruction.shatterWindshield(this.vehicle)) {
        this.audio.playGlassShatter();
        this.scorer.addEvent('VIDRO QUEBRADO!', 800, '#38bdf8');
      }
    }

    if (intensity > 0.76) {
      const intactWheels = this.vehicle.wheels
        .map((w, i) => ({ w, i }))
        .filter((x) => !x.w.detached);
      if (intactWheels.length > 1) {
        const pick = intactWheels[Math.floor(Math.random() * intactWheels.length)];
        if (this.destruction.detachWheel(this.vehicle, pick.i)) {
          this.scorer.partsDetached++;
          this.scorer.addEvent('RODA ARRANCADA!', 950, '#f43f5e');
        }
      }
    }

    if (intensity > 0.56 && !this.dummy.dismounted) {
      this.triggerDismount(intensity);
    }
  }

  triggerDismount(power = 0.85) {
    if (this.dummy.dismounted) return;
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(this.vehicle.root.quaternion);
    const impulse = fwd.multiplyScalar(8 + power * 10).add(new THREE.Vector3(0, 6.5 + power * 5, 0));
    this.dummy.dismount(this.vehicle, impulse);
    this.scorer.dismounted = true;
    this.audio.playCartoonPop();
    this.scorer.addEvent('EJEÇÃO RAGDOLL!', 1500, '#22d3ee');
    this.onHudPulse?.('EJEÇÃO!');
  }

  update(dt) {
    if (this.finished) return;
    this.elapsed += dt;
    if (this.impactCooldown > 0) this.impactCooldown -= dt;

    const lv = this.vehicle.body ? this.vehicle.body.linvel() : { x: 0, y: 0, z: 0 };
    const curVel = new THREE.Vector3(lv.x, lv.y, lv.z);
    const dv = this.lastVelVec.clone().sub(curVel);
    const deltaV = dv.length();
    this.lastVelVec.copy(curVel);
    this.lastSpeed = curVel.length();

    if (deltaV > 6.2) {
      const intensity = Math.min(1.2, (deltaV - 4.5) / 17);
      const hitDir = dv.clone().normalize().negate(); // pushes inward opposite velocity change
      const hitPos = this.vehicle.root.position.clone().addScaledVector(hitDir, -1.1).add(new THREE.Vector3(0, 0.35, 0));
      this.handleImpact(intensity, hitPos, hitDir);
    }

    this.scorer.update(dt, this.vehicle.isAirborne, this.dummy.getSpeed());

    if (this.mode.id === 'race') {
      const cps = this.mapBuilder.checkpoints;
      const targetCp = cps[this.checkpointIndex];
      if (targetCp) {
        targetCp.mesh.rotation.y += dt * 1.4;
        const vp = this.vehicle.root.position;
        const xzDist = Math.hypot(vp.x - targetCp.pos.x, vp.z - targetCp.pos.z);
        const dy = Math.abs(vp.y - targetCp.pos.y);
        if (xzDist < targetCp.radius && dy < 12) {
          this.audio.playCartoonPop();
          this.scorer.addEvent(`CHECKPOINT ${this.checkpointIndex + 1}/${cps.length}`, 750, '#22c55e');
          this.checkpointIndex++;
          if (this.checkpointIndex >= cps.length) {
            const timeBonus = Math.max(500, Math.round(this.timeLeft * 120));
            this.scorer.addEvent('CHEGADA!', timeBonus, '#22c55e');
            this.finish(true, `Corrida concluída em ${this.elapsed.toFixed(1)}s!`);
            return;
          }
          this.mapBuilder.setCheckpointsVisible(true, this.checkpointIndex);
        }
      }
    }

    if (this.mode.duration > 0) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        if (this.mode.id === 'challenge') {
          const won = this.scorer.score >= this.mode.targetScore;
          this.finish(
            won,
            won ? 'Desafio concluído!' : `Meta era ${this.mode.targetScore.toLocaleString()} pts.`
          );
        } else if (this.mode.id === 'race') {
          this.finish(false, 'Tempo esgotado antes da linha de chegada.');
        } else {
          this.finish(true, 'Tempo encerrado! Confira sua destruição.');
        }
      }
    }
  }

  finish(success, summary) {
    if (this.finished) return;
    this.finished = true;
    this.onFinish?.({
      success,
      summary,
      score: Math.floor(this.scorer.score),
      partsDetached: this.scorer.partsDetached,
      impacts: this.scorer.impacts,
      dismounted: this.scorer.dismounted,
      elapsed: this.elapsed,
    });
  }
}
