// 테이블 위 구성품 하나. 자리(home)를 알고 있고, 들어 올리기와 옮기기를 담당합니다.
import * as THREE from '../../vendor/three.js';
import { tween, ease, speed } from './anim.js';
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
export const pose = t => t.q ? t.q.clone() : new THREE.Quaternion().setFromAxisAngle(Y, t.yaw || 0).multiply(q1.setFromAxisAngle(X, t.tilt || 0)).multiply(q2.setFromAxisAngle(Z, t.flip ? Math.PI : 0));
export class Piece {
  constructor(pieces, mesh, o = {}) {
    this.o = new THREE.Group(); this.in = new THREE.Group(); this.in.add(mesh); this.o.add(this.in); this.mesh = mesh; this.lift = 0; this.liftTo = 0; this.kind = o.kind || ''; Object.assign(this, o); this.o.userData.piece = this; this.P = pieces; this.th = o.th || 0;
    if (o.contact) { this.shade = pieces.kit.contact(...o.contact); pieces.g.add(this.shade); } pieces.g.add(this.o); pieces.list.add(this); this.busy = 0; if (this.home) this.put(this.home());
  }
  // flip이면 뒷면이 위로 오므로 두께만큼 올림
  target(t) { return new THREE.Vector3(t.x, (t.y || 0) + (t.flip ? this.th : 0), t.z); }
  put(t) { if (!t) { this.o.visible = false; if (this.shade) this.shade.visible = false; return this; } this.o.visible = true; this.at = t; this.job = null; this.o.position.copy(this.target(t)); this.o.quaternion.copy(pose(t)); this.ground = t.y || 0; this.shadow(); this.P.stage.invalidate(); return this; }
  shadow() { const s = this.shade; if (!s) return; const h = this.o.position.y + this.lift - (this.ground || 0); s.visible = this.o.visible && !this.show && h < 3; const f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.o.quaternion); s.rotation.y = Math.atan2(-f.x, -f.z); s.position.set(this.o.position.x + .06 + h * .2, (this.ground || 0) + .012, this.o.position.z - .05 - h * .16); s.scale.setScalar(1 + h * .05); }
  async to(t, { dur = .55, arc = 3, delay = 0, e = ease.io, onStart } = {}) {
    if (!t) { this.o.visible = false; if (this.shade) this.shade.visible = false; return; } const job = this.job = {}; this.at = t; const p0 = new THREE.Vector3(), a = new THREE.Quaternion(), b = pose(t), p1 = this.target(t); let g0 = 0, on = false; this.busy++;
    await tween(dur, (m, k) => { if (this.job !== job) return; if (!on) { on = true; this.o.visible = true; p0.copy(this.o.position); p0.y += this.lift; this.lift = this.liftTo = 0; this.in.position.y = 0; a.copy(this.o.quaternion); if (a.dot(b) < 0) b.set(-b.x, -b.y, -b.z, -b.w); g0 = this.ground || 0; onStart?.(); } this.o.position.lerpVectors(p0, p1, m); this.o.position.y += Math.sin(Math.PI * m) * arc; this.o.quaternion.slerpQuaternions(a, b, m); this.ground = k < .5 ? g0 : t.y || 0; this.shadow(); this.P.stage.invalidate(); }, e, delay);
    this.busy--; if (this.job === job) this.put(t);
  }
  go(o) { return this.to(this.home?.(), o); }
  remove() { this.job = null; this.o.removeFromParent(); this.shade?.removeFromParent(); this.P.list.delete(this); this.P.stage.invalidate(); }
  update(dt) { const d = this.liftTo - this.lift; if (!d) return; this.lift = Math.abs(d) < .01 ? this.liftTo : this.lift + d * Math.min(1, dt * 14); this.in.position.y = this.lift; this.shadow(); this.P.stage.invalidate(); }
}
export class Pieces {
  constructor(stage, kit) { this.stage = stage; this.kit = kit; this.g = new THREE.Group(); stage.scene.add(this.g); this.list = new Set(); this.ray = new THREE.Raycaster(); }
  add(mesh, o) { return new Piece(this, mesh, o); }
  update(dt) { for (const p of this.list) p.update(dt); }
  clear() { for (const p of [...this.list]) p.remove(); }
  pick(ray) { this.g.updateMatrixWorld(); this.ray.ray.copy(ray); const L = []; for (const p of this.list) if (p.o.visible && !p.mute) L.push(p.o); for (const h of this.ray.intersectObjects(L, true)) { let o = h.object; while (o && !o.userData.piece) o = o.parent; if (o) return { piece: o.userData.piece, d: h.distance, point: h.point }; } return null; }
}
