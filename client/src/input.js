// One view of the player's hands, whether they come from VR controllers or a mouse and keyboard.
import * as THREE from 'three';
const mk = () => ({ on: false, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), rayPos: new THREE.Vector3(), rayQuat: new THREE.Quaternion(), trigger: false, triggerDown: false, triggerUp: false, grip: false, gripDown: false, gripUp: false, a: false, aDown: false, b: false, bDown: false, stick: [0, 0], click: false, clickDown: false, gp: null, aim: new THREE.Quaternion() });
const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, 0, 0));
// WebXR grip space: -z runs along a held rod towards the thumb, +x comes out of the back of the right hand (out of the palm of the left), +y points back to the arm.
// The hand models have their fingers along -z and the palm facing -y, so these turn a grip pose into the pose of the real hand.
const B = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)));
export const PALM = { R: B([0, 0, 1], [1, 0, 0], [0, 1, 0]), L: B([0, 0, -1], [-1, 0, 0], [0, 1, 0]) };
/** Direction things in the hand point in, worked out from the hand alone: how a Touch controller sits in the fist. Used for other players. */
const G = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 4, 0, 0)), OFF = { L: PALM.L.clone().invert().multiply(G.clone().invert()).multiply(FLAT), R: PALM.R.clone().invert().multiply(G.clone().invert()).multiply(FLAT) };
export const aimFromHand = (side, q, out) => out.copy(q).multiply(OFF[side]);

export class Input {
  constructor(renderer, dom) {
    this.r = renderer; this.dom = dom; this.L = mk(); this.R = mk(); this.head = { pos: new THREE.Vector3(0, 0.62, 0), quat: new THREE.Quaternion() }; this.vr = false;
    this.keys = new Set(); this.pressed = new Set(); this.look = { yaw: 0, pitch: 0 }; this.mouse = [false, false]; this.wheel = 0; this.locked = false; this.textTarget = null;
    addEventListener('keydown', (e) => { if (e.repeat) return; if (this.textTarget) { this.textTarget(e); e.preventDefault(); return; } this.keys.add(e.code); this.pressed.add(e.code); if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.mouse[0] = false; });
    dom.addEventListener('mousedown', (e) => { if (this.vr) return; if (!this.locked && !this.drag) { this.lock(); return; } if (e.button === 0) { this.mouse[0] = true; this.pressed.add('Mouse0'); } });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse[0] = false; });
    addEventListener('mousemove', (e) => { if (!this.locked && !(this.drag && e.buttons & 2)) return; this.look.yaw -= e.movementX * 0.0022; this.look.pitch = Math.max(-1.45, Math.min(1.45, this.look.pitch - e.movementY * 0.0022)); });
    dom.addEventListener('wheel', (e) => { e.preventDefault(); this.wheel += e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); }, { passive: false });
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
      h.on = true; h.pos.copy(g.transform.position); const o = a || g; h.rayPos.copy(o.transform.position); h.rayQuat.copy(o.transform.orientation); h.aim.copy(h.rayQuat).multiply(FLAT); h.quat.copy(g.transform.orientation).multiply(PALM[side]);
      const p = s.gamepad; h.gp = p; if (!p) continue; const v = (i) => p.buttons[i]?.value || 0;
      this.#edge(h, 'trigger', v(0) > (h.trigger ? 0.35 : 0.6)); this.#edge(h, 'grip', v(1) > (h.grip ? 0.3 : 0.55)); this.#edge(h, 'click', !!p.buttons[3]?.pressed); this.#edge(h, 'a', !!p.buttons[4]?.pressed); this.#edge(h, 'b', !!p.buttons[5]?.pressed); h.stick = [p.axes[2] || 0, p.axes[3] || 0];
    }
  }
  #desktop() {
    this.head.quat.setFromEuler(new THREE.Euler(this.look.pitch, 0, 0)); const R = this.R; R.on = this.L.on = true; R.rayPos.copy(this.head.pos); R.rayQuat.copy(this.head.quat);
    // `pressed` too: on a slow computer a quick click can start and end between two frames
    this.#edge(R, 'trigger', this.mouse[0] || this.pressed.has('Mouse0')); this.#edge(R, 'b', this.keys.has('KeyF') || this.pressed.has('KeyF')); this.#edge(R, 'a', false); this.#edge(this.L, 'trigger', false); this.#edge(this.L, 'b', false);
  }
}
