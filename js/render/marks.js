// 놓을 수 있는 자리와 고른 것을 은은하게 알려 주는 표시
import * as THREE from '../../vendor/three.js';
const mat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { s: { value: new THREE.Vector2(1, 1) }, r: { value: .3 }, t: { value: .12 }, f: { value: 0 }, c: { value: new THREE.Color() }, a: { value: 1 } }, vertexShader: 'varying vec2 p; uniform vec2 s; void main(){ vec3 q=position; q.xz*=(s+.6)*2.; p=q.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }',
  fragmentShader: 'varying vec2 p; uniform vec2 s; uniform float r,t,f,a; uniform vec3 c; void main(){ vec2 q=abs(p)-s+r; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r; float o=1.-smoothstep(t,t+.09,abs(d)); float i=(1.-smoothstep(-.06,.03,d))*f; gl_FragColor=vec4(c,a*max(o,i));\n#include <colorspace_fragment>\n}' });
export class Marks {
  constructor(stage) { this.stage = stage; this.g = new THREE.Group(); stage.scene.add(this.g); this.pool = []; this.geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.sets = {}; this.t = 0; this.n = 0; }
  // name마다 따로 관리. list: [{x,y,z,w,h,yaw,r,c,fill,a,still}]
  set(name, list) { if (!list?.length && !this.sets[name]) return; this.sets[name] = list?.length ? list : null; this.draw(); }
  clear() { this.sets = {}; this.draw(); }
  draw() { const L = Object.values(this.sets).filter(Boolean).flat(); this.n = L.length; while (this.pool.length < L.length) { const m = new THREE.Mesh(this.geo, mat()); m.renderOrder = 3; m.userData.ghost = true; this.pool.push(m); this.g.add(m); } this.pool.forEach((m, i) => { const o = L[i]; m.visible = !!o; if (!o) return; m.position.set(o.x, (o.y || 0) + .02, o.z); m.rotation.y = o.yaw || 0; const u = m.material.uniforms; u.s.value.set(o.w / 2, o.h / 2); u.r.value = o.r ?? .35; u.t.value = o.t ?? .11; u.f.value = o.fill || 0; u.c.value.set(o.c || '#d9512f'); m.userData.a = o.a ?? 1; m.userData.still = o.still; u.a.value = m.userData.a; }); this.stage.invalidate(); }
  update(dt) { if (!this.n) return; this.t += dt; const k = .62 + .38 * Math.sin(this.t * 3.4); for (let i = 0; i < this.n; i++) { const m = this.pool[i]; if (!m.userData.still) m.material.uniforms.a.value = m.userData.a * k; } this.stage.invalidate(1); }
}
