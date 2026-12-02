export class CarsControls {
  constructor(canvas, keybinds, callbacks) {
    this.canvas = canvas;
    this.keybinds = keybinds;
    this.cb = callbacks || {};
    this.keys = new Set();

    // Touch / virtual controls state (multitouch safe)
    this.touchSteer = 0;
    this.touchThrottle = 0;
    this.touchBrake = false;
    this.wheelPointerId = null;
    this.wheelAngle = 0;
    this.orbitPointerId = null;
    this.lastOrbitX = 0;
    this.lastOrbitY = 0;
    this.activePedals = new Map(); // pointerId -> 'gas' | 'reverse' | 'brake' | 'left' | 'right'

    this._bindKeyboard();
    this._bindCanvasOrbit();
    this._bindMobileControls();
  }

  setKeybinds(next) {
    this.keybinds = next;
  }

  _bindKeyboard() {
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);

      if (e.code === this.keybinds.eject) this.cb.onEject?.();
      else if (e.code === this.keybinds.camera) this.cb.onCamera?.();
      else if (e.code === this.keybinds.slowmo) this.cb.onSlowMo?.();
      else if (e.code === this.keybinds.reset) this.cb.onReset?.();
      else if (e.code === 'Escape') this.cb.onPause?.();
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  _bindCanvasOrbit() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.orbitPointerId === null) {
        this.orbitPointerId = e.pointerId;
        this.lastOrbitX = e.clientX;
        this.lastOrbitY = e.clientY;
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.orbitPointerId) {
        const dx = e.clientX - this.lastOrbitX;
        const dy = e.clientY - this.lastOrbitY;
        this.lastOrbitX = e.clientX;
        this.lastOrbitY = e.clientY;
        this.cb.onOrbitDrag?.(dx, dy);
      }
    });
    const endOrbit = (e) => {
      if (e.pointerId === this.orbitPointerId) this.orbitPointerId = null;
    };
    window.addEventListener('pointerup', endOrbit);
    window.addEventListener('pointercancel', endOrbit);
  }

  _bindMobileControls() {
    const wheelEl = document.getElementById('virtual-wheel');
    if (wheelEl) {
      const updateWheelFromPoint = (clientX, clientY) => {
        const rect = wheelEl.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const normX = Math.max(-1, Math.min(1, dx / (rect.width * 0.45)));
        this.touchSteer = -normX; // +steer is left in our vehicle axis
        this.wheelAngle = normX * 75;
        wheelEl.style.transform = `rotate(${this.wheelAngle}deg)`;
      };

      wheelEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.wheelPointerId = e.pointerId;
        wheelEl.setPointerCapture?.(e.pointerId);
        updateWheelFromPoint(e.clientX, e.clientY);
      });
      wheelEl.addEventListener('pointermove', (e) => {
        if (e.pointerId === this.wheelPointerId) {
          e.preventDefault();
          updateWheelFromPoint(e.clientX, e.clientY);
        }
      });
      const releaseWheel = (e) => {
        if (e.pointerId === this.wheelPointerId) {
          this.wheelPointerId = null;
          this.touchSteer = 0;
          this.wheelAngle = 0;
          wheelEl.style.transform = 'rotate(0deg)';
        }
      };
      wheelEl.addEventListener('pointerup', releaseWheel);
      wheelEl.addEventListener('pointercancel', releaseWheel);
    }

    const bindHoldBtn = (id, role) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.activePedals.set(e.pointerId, role);
        el.classList.add('pressed');
        el.setPointerCapture?.(e.pointerId);
        this._recomputePedals();
      });
      const release = (e) => {
        if (this.activePedals.has(e.pointerId)) {
          this.activePedals.delete(e.pointerId);
          el.classList.remove('pressed');
          this._recomputePedals();
        }
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
    };

    bindHoldBtn('btn-gas', 'gas');
    bindHoldBtn('btn-reverse', 'reverse');
    bindHoldBtn('btn-brake', 'brake');
  }

  _recomputePedals() {
    let gas = false;
    let rev = false;
    let brk = false;
    for (const role of this.activePedals.values()) {
      if (role === 'gas') gas = true;
      if (role === 'reverse') rev = true;
      if (role === 'brake') brk = true;
    }
    this.touchThrottle = gas ? 1 : rev ? -1 : 0;
    this.touchBrake = brk;
  }

  getInput() {
    const kb = this.keybinds;
    const fwd = this.keys.has(kb.forward) || this.keys.has('ArrowUp');
    const bwd = this.keys.has(kb.backward) || this.keys.has('ArrowDown');
    const lft = this.keys.has(kb.left) || this.keys.has('ArrowLeft');
    const rgt = this.keys.has(kb.right) || this.keys.has('ArrowRight');
    const brk = this.keys.has(kb.handbrake);

    const kbThrottle = (fwd ? 1 : 0) - (bwd ? 1 : 0);
    const kbSteer = (lft ? 1 : 0) - (rgt ? 1 : 0);

    return {
      throttle: kbThrottle !== 0 ? kbThrottle : this.touchThrottle,
      steer: kbSteer !== 0 ? kbSteer : this.touchSteer,
      brake: brk || this.touchBrake,
    };
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }
}
