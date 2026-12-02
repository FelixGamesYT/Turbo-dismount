import * as THREE from '../../../lib/three.module.js';
import { loadGlobalSettings } from '../../../shared/settings.js';

export class FirstPersonMovement {
  constructor(canvas, player, facility, callbacks) {
    this.canvas = canvas;
    this.player = player;
    this.facility = facility;
    this.cb = callbacks || {};

    this.keys = new Set();
    this.joyX = 0;
    this.joyY = 0;
    this.joyPointerId = null;
    this.lookPointerId = null;
    this.lastLookX = 0;
    this.lastLookY = 0;
    this.mobileSprint = false;
    this.enabled = false;

    this._bindKeyboard();
    this._bindPointerLock();
    this._bindTouchControls();
  }

  setEnabled(v) {
    this.enabled = v;
    if (!v && document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
  }

  requestLock() {
    if (!this.enabled) return;
    if (this.canvas.requestPointerLock) {
      try {
        this.canvas.requestPointerLock();
      } catch {}
    }
  }

  _bindKeyboard() {
    this._onKeyDown = (e) => {
      if (!this.enabled) return;
      this.keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'KeyE') this.cb.onInteract?.();
      else if (e.code === 'KeyF') this.cb.onFlashlight?.();
      else if (e.code === 'Tab' || e.code === 'KeyI') {
        e.preventDefault();
        this.cb.onInventory?.();
      } else if (e.code === 'Escape') {
        this.cb.onPause?.();
      }
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  _bindPointerLock() {
    this._onMouseMove = (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.canvas) {
        const sens = 0.0022 * (loadGlobalSettings().sensitivity || 1);
        this.player.yaw -= e.movementX * sens;
        this.player.pitch = Math.max(-1.35, Math.min(1.35, this.player.pitch - e.movementY * sens));
      }
    };
    document.addEventListener('mousemove', this._onMouseMove);

    this.canvas.addEventListener('click', () => {
      if (this.enabled && window.matchMedia('(pointer: fine)').matches) {
        this.requestLock();
      }
    });
  }

  _bindTouchControls() {
    const joyZone = document.getElementById('cold-joystick');
    const knob = document.getElementById('cold-joy-knob');

    if (joyZone && knob) {
      const updateJoy = (cx, cy) => {
        const rect = joyZone.getBoundingClientRect();
        const centerX = rect.left + rect.width * 0.5;
        const centerY = rect.top + rect.height * 0.5;
        const maxR = rect.width * 0.38;
        let dx = cx - centerX;
        let dy = cy - centerY;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.joyX = dx / maxR;
        this.joyY = dy / maxR;
      };

      joyZone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.joyPointerId = e.pointerId;
        joyZone.setPointerCapture?.(e.pointerId);
        updateJoy(e.clientX, e.clientY);
      });
      joyZone.addEventListener('pointermove', (e) => {
        if (e.pointerId === this.joyPointerId) {
          e.preventDefault();
          updateJoy(e.clientX, e.clientY);
        }
      });
      const resetJoy = (e) => {
        if (e.pointerId === this.joyPointerId) {
          this.joyPointerId = null;
          this.joyX = 0;
          this.joyY = 0;
          knob.style.transform = 'translate(0px, 0px)';
        }
      };
      joyZone.addEventListener('pointerup', resetJoy);
      joyZone.addEventListener('pointercancel', resetJoy);
    }

    // Right-side touch drag look (simultaneous with left joystick!)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.canvas) return;
      if (this.lookPointerId === null && e.pointerId !== this.joyPointerId) {
        this.lookPointerId = e.pointerId;
        this.lastLookX = e.clientX;
        this.lastLookY = e.clientY;
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.enabled || e.pointerId !== this.lookPointerId) return;
      const dx = e.clientX - this.lastLookX;
      const dy = e.clientY - this.lastLookY;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
      const sens = 0.0042 * (loadGlobalSettings().sensitivity || 1);
      this.player.yaw -= dx * sens;
      this.player.pitch = Math.max(-1.35, Math.min(1.35, this.player.pitch - dy * sens));
    });
    const endLook = (e) => {
      if (e.pointerId === this.lookPointerId) this.lookPointerId = null;
    };
    window.addEventListener('pointerup', endLook);
    window.addEventListener('pointercancel', endLook);

    const sprintBtn = document.getElementById('btn-cold-sprint');
    if (sprintBtn) {
      sprintBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.mobileSprint = true;
        sprintBtn.classList.add('active');
      });
      const stopSprint = () => {
        this.mobileSprint = false;
        sprintBtn.classList.remove('active');
      };
      sprintBtn.addEventListener('pointerup', stopSprint);
      sprintBtn.addEventListener('pointercancel', stopSprint);
    }
  }

  _collidesAt(x, z) {
    const r = this.player.radius;
    const cols = this.facility.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (!c.active) continue;
      const closestX = Math.max(c.minX, Math.min(x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < r * r) {
        return true;
      }
    }
    return false;
  }

  update(dt) {
    if (!this.enabled) return { moving: false, sprinting: false };

    let inputFwd = 0;
    let inputSide = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputFwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputFwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputSide += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputSide -= 1;

    if (Math.abs(this.joyY) > 0.08) inputFwd -= this.joyY;
    if (Math.abs(this.joyX) > 0.08) inputSide += this.joyX;

    const len = Math.hypot(inputFwd, inputSide);
    const moving = len > 0.05;
    if (len > 1) {
      inputFwd /= len;
      inputSide /= len;
    }

    const wantsSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.mobileSprint;
    const sprinting = wantsSprint && moving && this.player.stamina > 4;

    if (sprinting) {
      this.player.stamina = Math.max(0, this.player.stamina - dt * 28);
    } else {
      this.player.stamina = Math.min(100, this.player.stamina + dt * 18);
    }

    if (moving) {
      const speed = sprinting ? 5.6 : 3.45;
      const sin = Math.sin(this.player.yaw);
      const cos = Math.cos(this.player.yaw);

      // Forward is (-sin, -cos) in Three.js camera coords; Right is (cos, -sin)
      const vx = (-sin * inputFwd + cos * inputSide) * speed * dt;
      const vz = (-cos * inputFwd - sin * inputSide) * speed * dt;

      // Axis-separated sliding collision
      const nextX = this.player.position.x + vx;
      if (!this._collidesAt(nextX, this.player.position.z)) {
        this.player.position.x = nextX;
      }
      const nextZ = this.player.position.z + vz;
      if (!this._collidesAt(this.player.position.x, nextZ)) {
        this.player.position.z = nextZ;
      }
    }

    this.player.syncCamera(moving, sprinting, dt);
    return { moving, sprinting };
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    document.removeEventListener('mousemove', this._onMouseMove);
  }
}
