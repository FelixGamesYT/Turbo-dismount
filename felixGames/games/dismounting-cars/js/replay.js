export class ReplayRecorder {
  constructor(maxFrames = 480) {
    this.maxFrames = maxFrames;
    this.frames = [];
    this.isPlaying = false;
    this.playCursor = 0;
  }

  clear() {
    this.frames = [];
    this.isPlaying = false;
    this.playCursor = 0;
  }

  recordFrame(vehicle, dummy) {
    if (this.isPlaying || !vehicle || !dummy) return;
    const frame = {
      vehicle: vehicle.getWorldState(),
      dummy: dummy.getWorldState(),
    };
    this.frames.push(frame);
    if (this.frames.length > this.maxFrames) {
      this.frames.shift();
    }
  }

  startPlayback() {
    if (this.frames.length < 5) return false;
    this.isPlaying = true;
    this.playCursor = 0;
    return true;
  }

  stopPlayback() {
    this.isPlaying = false;
  }

  stepPlayback(vehicle, dummy, speed = 1.0) {
    if (!this.isPlaying || this.frames.length === 0) return false;
    const idx = Math.min(this.frames.length - 1, Math.floor(this.playCursor));
    const frame = this.frames[idx];
    if (frame) {
      vehicle.applyReplayState(frame.vehicle);
      dummy.applyReplayState(frame.dummy);
    }
    this.playCursor += speed;
    if (this.playCursor >= this.frames.length) {
      this.playCursor = 0; // loop cleanly
    }
    return { index: idx, total: this.frames.length };
  }

  scrub(normalized, vehicle, dummy) {
    if (this.frames.length === 0) return;
    const idx = Math.max(0, Math.min(this.frames.length - 1, Math.floor(normalized * (this.frames.length - 1))));
    this.playCursor = idx;
    const frame = this.frames[idx];
    if (frame) {
      vehicle.applyReplayState(frame.vehicle);
      dummy.applyReplayState(frame.dummy);
    }
  }
}
