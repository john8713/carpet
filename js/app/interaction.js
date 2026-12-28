// 마우스와 터치 입력: 구성품 집기, 테이블 이동, 회전, 확대. 무엇을 할 수 있는지는 game에게 물어봅니다.
import * as THREE from '../../vendor/three.js';
const P = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), N = new THREE.Vector2(), AX = new THREE.Vector3(), TQ = new THREE.Quaternion();
export class Interaction {
  constructor(stage, rig, game) {
    Object.assign(this, { stage, rig, game }); this.pts = new Map(); this.ray = new THREE.Raycaster(); this.hover = null; this.drag = null; const el = this.el = stage.renderer.domElement;
    el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.move(e)); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, e => this.up(e)); el.addEventListener('pointerleave', () => { if (!this.drag) this.setHover(null); });
    el.addEventListener('wheel', e => { e.preventDefault(); rig.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0022)); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('dblclick', () => { if (!this.target) game.tool('home'); });
  }
  cast(e) { const r = this.el.getBoundingClientRect(); N.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); this.ray.setFromCamera(N, this.stage.camera); return this.ray.ray; }
  hit(e) { return this.game.table.pcs.pick(this.cast(e)); }
  at(e, y) { P.constant = -y; return this.cast(e).intersectPlane(P, new THREE.Vector3()); }
  setHover(p) { if (this.hover === p) return; if (this.hover) this.hover.liftTo = this.hover.base || 0; this.hover = p; if (p) { const l = this.game.lift(p); if (l) p.liftTo = (p.base || 0) + l; } this.game.hovered(p); }
  pp() { const [a, b] = [...this.pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  down(e) {
    try { this.el.setPointerCapture(e.pointerId); } catch {} this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.pts.size === 2) { this.cancel(); this.mode = 'pinch'; this.pinch = this.pp(); return; } if (this.pts.size > 2) return;
    this.sx = e.clientX; this.sy = e.clientY; this.moved = false; this.touch = e.pointerType !== 'mouse'; const h = this.hit(e); this.target = h?.piece || null; this.mode = e.button === 2 || e.button === 1 || e.altKey ? 'orbit' : this.target && this.game.canDrag(this.target) ? 'drag' : 'pan'; clearTimeout(this.lp);
    if (this.target?.kind === 'card' || this.target?.kind === 'good' || this.target?.kind === 'pile' || this.target?.kind === 'help') { if (e.button === 2) this.game.peek(this.target); if (this.touch) this.lp = setTimeout(() => { if (!this.moved) { this.long = true; this.game.peek(this.target); } }, 380); }
  }
  move(e) {
    const p = this.pts.get(e.pointerId), g = this.game;
    if (!p) { if (e.pointerType === 'mouse') { const h = this.hit(e)?.piece || null; this.setHover(h); this.el.style.cursor = h && g.canDrag(h) ? 'grab' : h && g.canTap(h) ? 'pointer' : ''; } return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (this.mode === 'pinch' && this.pts.size >= 2) { const q = this.pp(), o = this.pinch; let da = q.a - o.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; this.rig.zoom(o.d / Math.max(20, q.d)); this.rig.want.yaw += da; this.rig.pan(q.x - o.x, q.y - o.y); this.pinch = q; return; }
    if (!this.moved) { if (Math.hypot(e.clientX - this.sx, e.clientY - this.sy) < (this.touch ? 9 : 4)) return; this.moved = true; clearTimeout(this.lp); g.peek(null); if (this.mode === 'drag') { if (!g.canDrag(this.target)) this.mode = 'pan'; else this.grab(this.target); } }
    if (this.mode === 'drag') { const v = this.at(e, 3.4); if (v) { this.drag.to.copy(v); this.drag.over = this.at(e, .4); g.dragging(this.drag.p, this.drag.over); } } else if (this.mode === 'orbit') this.rig.orbit(dx, dy); else if (this.mode === 'pan') this.rig.pan(dx, dy);
  }
  grab(p) { this.setHover(null); p.job = null; p.lift = p.liftTo = 0; p.in.position.y = 0; p = this.game.dragStart(p) || p; p.job = null; p.held = true; this.drag = { p, to: p.o.position.clone().setY(3.4), v: new THREE.Vector3(), q0: p.o.quaternion.clone(), over: p.o.position.clone() }; this.el.style.cursor = 'grabbing'; }
  cancel() { if (this.drag) { const d = this.drag; this.drag = null; d.p.held = false; this.game.drop(d.p, null, d.v); } }
  up(e) {
    if (!this.pts.delete(e.pointerId)) return; clearTimeout(this.lp); const g = this.game; if (this.mode === 'pinch') { if (!this.pts.size) this.mode = null; else this.mode = 'none'; return; } if (this.long || e.button === 2) { this.long = false; g.peek(null); this.cancel(); return; }
    if (this.drag) { const d = this.drag; this.drag = null; d.p.held = false; this.el.style.cursor = ''; g.drop(d.p, e.type === 'pointercancel' ? null : d.over, d.v); return; } if (!this.moved && e.type !== 'pointercancel') g.tap(this.target, this.at(e, .4));
  }
  update(dt) {
    const d = this.drag; if (!d) return; const o = d.p.o, p0 = o.position.clone(), k = 1 - Math.exp(-dt * 18); o.position.lerp(d.to, k); d.v.lerp(p0.subVectors(o.position, p0).divideScalar(Math.max(dt, .004)), .25); const s = d.v.length(); o.quaternion.copy(d.q0); if (s > .5) { AX.set(d.v.z / s, 0, -d.v.x / s); TQ.setFromAxisAngle(AX, Math.min(.5, s * .006)); o.quaternion.premultiply(TQ); } d.p.ground = .02; d.p.shadow(); this.stage.invalidate();
  }
}
