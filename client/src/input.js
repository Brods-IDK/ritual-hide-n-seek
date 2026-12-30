// One view of the player's hands, whether they come from VR controllers or a mouse and keyboard.
import * as THREE from 'three';
const mk = () => ({ on: false, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), rayPos: new THREE.Vector3(), rayQuat: new THREE.Quaternion(), trigger: false, triggerDown: false, triggerUp: false, grip: false, gripDown: false, gripUp: false, a: false, aDown: false, b: false, bDown: false, stick: [0, 0], click: false, clickDown: false, gp: null });
const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, 0, 0));
const ROLL = { L: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.45), R: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.45) };

export class Input {
  constructor(renderer, dom) {
    this.r = renderer; this.dom = dom; this.L = mk(); this.R = mk(); this.head = { pos: new THREE.Vector3(0, 0.62, 0), quat: new THREE.Quaternion() }; this.vr = false;
    this.keys = new Set(); this.pressed = new Set(); this.look = { yaw: 0, pitch: 0 }; this.mouse = [false, false]; this.locked = false; this.textTarget = null;
    addEventListener('keydown', (e) => { if (e.repeat) return; if (this.textTarget) { this.textTarget(e); e.preventDefault(); return; } this.keys.add(e.code); this.pressed.add(e.code); if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.mouse[0] = false; });
    dom.addEventListener('mousedown', (e) => { if (this.vr) return; if (!this.locked && !this.drag) { this.lock(); return; } if (e.button === 0) { this.mouse[0] = true; this.pressed.add('Mouse0'); } });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse[0] = false; });
    addEventListener('mousemove', (e) => { if (!this.locked && !(this.drag && e.buttons & 2)) return; this.look.yaw -= e.movementX * 0.0022; this.look.pitch = Math.max(-1.45, Math.min(1.45, this.look.pitch - e.movementY * 0.0022)); });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === dom; this.onlock?.(this.locked); });
  }
  /** Capture the mouse. Where the page is not allowed to, fall back to right-drag looking. */
  lock() { const no = () => { this.drag = true; this.onlock?.(true); }; try { const p = this.dom.requestPointerLock(); p?.catch?.(no); } catch { no(); } }
  hit(code) { return this.pressed.has(code); }
  haptic(side, amp = 0.4, ms = 30) { try { this[side].gp?.hapticActuators?.[0]?.pulse(amp, ms); } catch { /* not supported */ } }
  update(frame, dt) {
    this.vr = !!(frame && this.r.xr.isPresenting);
    if (this.vr) this.#xr(frame); else this.#desktop(dt);
    this.pressed.clear();
  }
  #edge(h, k, v) { h[k + 'Down'] = v && !h[k]; if (k + 'Up' in h) h[k + 'Up'] = !v && h[k]; h[k] = v; }
  #xr(frame) {
    const ref = this.r.xr.getReferenceSpace(), vp = frame.getViewerPose(ref); if (vp) { const t = vp.transform; this.head.pos.copy(t.position); this.head.quat.copy(t.orientation); }
    this.L.on = this.R.on = false;
    for (const s of frame.session.inputSources) {
      const side = s.handedness === 'left' ? 'L' : s.handedness === 'right' ? 'R' : null; if (!side || !s.gripSpace) continue; const h = this[side], g = frame.getPose(s.gripSpace, ref), a = frame.getPose(s.targetRaySpace, ref); if (!g) continue;
      h.on = true; h.pos.copy(g.transform.position); const o = a || g; h.rayPos.copy(o.transform.position); h.rayQuat.copy(o.transform.orientation); h.quat.copy(h.rayQuat).multiply(FLAT).multiply(ROLL[side]);
      const p = s.gamepad; h.gp = p; if (!p) continue; const v = (i) => p.buttons[i]?.value || 0;
      this.#edge(h, 'trigger', v(0) > (h.trigger ? 0.35 : 0.6)); this.#edge(h, 'grip', v(1) > (h.grip ? 0.3 : 0.55)); this.#edge(h, 'click', !!p.buttons[3]?.pressed); this.#edge(h, 'a', !!p.buttons[4]?.pressed); this.#edge(h, 'b', !!p.buttons[5]?.pressed); h.stick = [p.axes[2] || 0, p.axes[3] || 0];
    }
  }
  #desktop() {
    this.head.quat.setFromEuler(new THREE.Euler(this.look.pitch, 0, 0)); const R = this.R; R.on = this.L.on = true; R.rayPos.copy(this.head.pos); R.rayQuat.copy(this.head.quat);
    this.#edge(R, 'trigger', this.mouse[0]); this.#edge(R, 'b', this.keys.has('KeyF')); this.#edge(R, 'a', false); this.#edge(this.L, 'trigger', false); this.#edge(this.L, 'b', false);
  }
}
