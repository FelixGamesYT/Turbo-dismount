export class ScoreManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.events = [];
    this.airTime = 0;
    this.partsDetached = 0;
    this.impacts = 0;
    this.dismounted = false;
    this.maxRagdollSpeed = 0;
    this.onEventCallback = null;
  }

  addEvent(label, basePoints, color = '#ff8c42') {
    const pts = Math.round(basePoints * this.combo);
    this.score += pts;
    this.combo = Math.min(8, +(this.combo + 0.25).toFixed(2));
    this.comboTimer = 3.2;

    const ev = { label, points: pts, color, time: performance.now() };
    this.events.unshift(ev);
    if (this.events.length > 5) this.events.pop();
    if (this.onEventCallback) this.onEventCallback(ev);
    return pts;
  }

  update(dt, isAirborne, ragdollSpeed) {
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }
    if (isAirborne) {
      this.airTime += dt;
      if (this.airTime > 0.65 && Math.floor(this.airTime * 4) !== Math.floor((this.airTime - dt) * 4)) {
        this.score += Math.round(65 * this.combo);
      }
    } else {
      if (this.airTime > 0.8) {
        this.addEvent(`VOO ${this.airTime.toFixed(1)}s`, Math.round(this.airTime * 320), '#38bdf8');
      }
      this.airTime = 0;
    }

    if (this.dismounted && ragdollSpeed > this.maxRagdollSpeed) {
      this.maxRagdollSpeed = ragdollSpeed;
    }
  }
}
