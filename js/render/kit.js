// 구성품의 모양과 재질: 카드, 천, 판, 금화, 토큰, 주사위. 모든 모서리에 베벨이 있습니다. (단위 cm)
import * as THREE from '../../vendor/three.js';
import { COLORS, CLOTH } from '../game/data.js';
export const INK = '#1e2650', CREAM = '#fbf3df';
export const SIZE = { card: [6.3, 8.8, .045], tile: [5.08, 5.08, .25], spot: [5.08, 5.08, .22], mat: [20, 30, .3], board: [50.8, 50.8, .32] };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// 둥근 모서리와 베벨이 있는 판. rt, rb: 윗면과 아랫면에 쓸 그림 칸 [u0,v0,u1,v1]
export function slab(w, h, r, t, b = .04, rt = [0, 0, 1, 1], rb = rt, seg = 2) {
  const a = w / 2 - b, d = h / 2 - b, q = Math.max(.01, r - b), s = new THREE.Shape();
  s.moveTo(-a + q, -d); s.lineTo(a - q, -d); s.absarc(a - q, -d + q, q, -Math.PI / 2, 0); s.lineTo(a, d - q); s.absarc(a - q, d - q, q, 0, Math.PI / 2); s.lineTo(-a + q, d); s.absarc(-a + q, d - q, q, Math.PI / 2, Math.PI); s.lineTo(-a, -d + q); s.absarc(-a + q, -d + q, q, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.002, t - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 6 }); g.translate(0, 0, b); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, u1 = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + .5, v = .5 - p.getZ(i) / h, dn = n.getY(i) < -.5, R = dn ? rb : rt, U = dn ? 1 - u : u; uv.setXY(i, R[0] + (R[2] - R[0]) * U, R[1] + (R[3] - R[1]) * v); u1[i * 2] = p.getX(i) / .9; u1[i * 2 + 1] = p.getZ(i) / .9; }
  g.setAttribute('uv1', new THREE.BufferAttribute(u1, 2)); return g;
}
export const canvasTex = (w, h, f, st) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, st?.quality.aniso || 4); return t; };
const cardRect = c => { const x = c % 8, y = c >> 3; return [x / 8 + .0004, 1 - (y + 1) * 715 / 4096 + .0004, (x + 1) / 8 - .0004, 1 - y * 715 / 4096 - .0004]; };
const tileRect = c => { const x = c % 4, y = c >> 2; return [(x * 340 + 2) / 1536, 1 - (y * 340 + 338) / 1024, (x * 340 + 338) / 1536, 1 - (y * 340 + 2) / 1024]; };

export class Kit {
  constructor(stage, T, glb) {
    this.stage = stage; this.T = T; this.geo = new Map(); const an = Math.min(stage.quality.aniso, stage.renderer.capabilities.getMaxAnisotropy());
    for (const k in T) { T[k].anisotropy = an; if (!/N$|R$/.test(k)) T[k].colorSpace = THREE.SRGBColorSpace; } for (const k of ['wood', 'woodN', 'woodR', 'felt', 'feltN', 'linen']) T[k].wrapS = T[k].wrapT = THREE.RepeatWrapping;
    const ln = T.linen; ln.channel = 1;
    const paper = (map, o = {}) => new THREE.MeshPhysicalMaterial({ map, normalMap: ln, normalScale: new THREE.Vector2(.1, .1), roughness: .58, clearcoat: .14, clearcoatRoughness: .45, ...o }), side = c => new THREE.MeshStandardMaterial({ color: c, roughness: .82 });
    this.m = { card: [paper(T.cards), side('#e9dfc8')], tile: paper(T.tiles, { roughness: .7, clearcoat: .05 }), tileSide: CLOTH.map(c => side(new THREE.Color(c).multiplyScalar(.72))), spotSide: side('#2a3160'), board: [paper(T.board, { roughness: .6 }), side('#273058')], matSide: side('#6d7076'), lid: [paper(T.lid), side('#273058')], cover: [paper(T.cover), side('#efe5cf')],
      wood: new THREE.MeshStandardMaterial({ map: T.wood, normalMap: T.woodN, roughnessMap: T.woodR, normalScale: new THREE.Vector2(.4, .4), roughness: 1, color: '#b98d63' }), felt: new THREE.MeshStandardMaterial({ map: T.felt, normalMap: T.feltN, color: '#35437c', roughness: .96, normalScale: new THREE.Vector2(.6, .6) }),
      gold: new THREE.MeshStandardMaterial({ color: '#c08a2c', metalness: .82, roughness: .42 }), pages: side('#f3ead6') };
    this.pawnM = COLORS.map(c => new THREE.MeshPhysicalMaterial({ color: c.c, roughness: .38, clearcoat: .2, clearcoatRoughness: .4 })); this.trim = new THREE.MeshPhysicalMaterial({ color: CREAM, roughness: .4, clearcoat: .15 }); this.trimGold = new THREE.MeshPhysicalMaterial({ color: '#d29a35', roughness: .4, clearcoat: .15 });
    this.glb = {}; glb.scene.updateMatrixWorld(true); glb.scene.traverse(o => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); this.glb[o.name] = g; } });
    // 금화: 테두리가 도톰한 금속 원반
    this.coinG = new THREE.LatheGeometry([[0, .02], [.72, .02], [.78, 0], [.92, 0], [.97, .05], [.97, .17], [.92, .22], [.78, .22], [.72, .2], [0, .2]].map(a => new THREE.Vector2(...a)), 36);
    { const p = this.coinG.attributes.position, uv = this.coinG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2 + .5, p.getZ(i) / 2 + .5); }
    const star = (g, c, bg) => { g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 82, 0, 7); g.stroke(); g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 28 : 60, a = i * Math.PI / 8; g.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } g.fill(); };
    this.coinM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, g => star(g, '#8a5a12', '#e2ac42'), stage), bumpMap: canvasTex(256, 256, g => star(g, '#404040', '#ffffff'), stage), bumpScale: 1.2, metalness: .72, roughness: .4 });
    // 번호 토큰
    this.tokenG = new THREE.LatheGeometry([[0, 0], [.86, 0], [.95, .05], [.95, .17], [.86, .22], [0, .22]].map(a => new THREE.Vector2(...a)), 36); { const p = this.tokenG.attributes.position, uv = this.tokenG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.9 + .5, .5 - p.getZ(i) / 1.9); }
    this.tokenM = new Map(); this.dieDefs = this.makeDice(); this.shadowM = new Map();
  }
  g(key, f) { if (!this.geo.has(key)) this.geo.set(key, f()); return this.geo.get(key); }
  mesh(g, m) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
  card(front, back, t = SIZE.card[2]) { const [w, h] = SIZE.card; return this.mesh(this.g(`c${front},${back},${t}`, () => slab(w, h, .32, t, Math.min(.03, t / 3), cardRect(front), cardRect(back), 1)), this.m.card); }
  tile(t) { const [w, h, d] = SIZE.tile; return this.mesh(this.g('t' + t, () => slab(w, h, .3, d, .05, tileRect(t))), [this.m.tile, this.m.tileSide[t]]); }
  spot(i) { const [w, h, d] = SIZE.spot; return this.mesh(this.g('s' + i, () => slab(w, h, .3, d, .05, tileRect(6 + i))), [this.m.tile, this.m.spotSide]); }
  mat(c) { // 양탄자 판: 밑판 + 칸을 나누는 얇은 띠
    const k = COLORS[c].key, map = this.T['mat_' + k], g = new THREE.Group(), [w, h, d] = SIZE.mat; this['mm' + k] ??= new THREE.MeshPhysicalMaterial({ map, normalMap: this.T.linen, normalScale: new THREE.Vector2(.12, .12), roughness: .66, clearcoat: .06 });
    g.add(this.mesh(this.g('mat', () => slab(w, h, .25, d, .06)), [this['mm' + k], this.m.matSide]));
    const bar = (x, z, a, b) => { const o = this.mesh(this.g(`bar${a},${b}`, () => slab(a, b, .06, .2, .04, [0, 0, 1, 1], [0, 0, 1, 1], 1)), this.barM ??= new THREE.MeshStandardMaterial({ color: '#262f5c', roughness: .6 })); o.position.set(x, d, z); g.add(o); };
    for (const x of [-8.25, -2.75, 2.75, 8.25]) bar(x, 0, .26, 22.2); for (let r = 0; r <= 4; r++) bar(0, -11 + 5.5 * r, 16.6, .26); return g;
  }
  board() { const [w, h, d] = SIZE.board; return this.mesh(this.g('board', () => slab(w, h, .5, d, .07)), this.m.board); }
  coin() { return this.mesh(this.coinG, this.coinM); }
  coins(n) { const m = new THREE.InstancedMesh(this.coinG, this.coinM, n); m.castShadow = m.receiveShadow = true; m.count = 0; m.frustumCulled = false; return m; }
  token(n, c) { const k = n + ',' + c; if (!this.tokenM.has(k)) this.tokenM.set(k, new THREE.MeshPhysicalMaterial({ roughness: .5, clearcoat: .15, map: canvasTex(192, 192, g => { g.fillStyle = COLORS[c].c; g.fillRect(0, 0, 192, 192); g.fillStyle = CREAM; g.beginPath(); g.arc(96, 96, 66, 0, 7); g.fill(); g.fillStyle = INK; g.font = '104px Num, Georgia, serif'; g.textAlign = 'center'; g.fillText(n, 96, 130); }, this.stage) })); return this.mesh(this.tokenG, this.tokenM.get(k)); }
  pawn(c) { const g = new THREE.Group(); g.add(this.mesh(this.glb.pawn_body, this.pawnM[c]), this.mesh(this.glb.pawn_trim, c === 3 ? this.trimGold : this.trim)); return g; }
  bag() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#46579a', roughness: 1, envMapIntensity: .7, side: THREE.DoubleSide }); g.add(this.mesh(this.glb.bag, m), this.mesh(this.glb.bag_cord, this.m.gold)); return g; }
  dish() { const g = this.glb.dish, p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 46 + .5; uv[i * 2 + 1] = p.getZ(i) / 46 + .27; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return this.mesh(g, new THREE.MeshStandardMaterial({ map: this.T.wood, roughness: .62, color: '#f3d9b4', side: THREE.DoubleSide })); }
  screen(c) { // 세 폭으로 접는 가림막
    const g = new THREE.Group(), m = this['sc' + c] ??= [new THREE.MeshPhysicalMaterial({ map: this.T['scr_' + COLORS[c].key], roughness: .6, clearcoat: .08 }), new THREE.MeshStandardMaterial({ color: '#efe5cf', roughness: .8 })], W = 19, H = 5.55;
    const part = (u0, u1, w) => { const o = this.mesh(this.g(`scr${u0}`, () => { const a = slab(w, H, .06, .12, .025, [u0, 0, u1, 1], [u0, 0, u1, 1], 1); a.rotateX(Math.PI / 2); a.translate(0, H / 2, 0); return a; }), m); return o; };
    const mid = part(.26, .74, W * .48), l = part(0, .26, W * .26), r = part(.74, 1, W * .26), wing = (o, s) => { const p = new THREE.Group(); p.position.set(s * W * .24, 0, 0); p.rotation.y = s * .62; o.position.x = s * W * .13; p.add(o); return p; };
    g.add(mid, wing(l, -1), wing(r, 1)); return g;
  }
  tray(w, h) { // 펠트를 깐 나무 주사위 판
    const g = new THREE.Group(), f = this.mesh(slab(w, h, .4, .3, .05), [this.m.felt, this.m.felt]); { const p = f.geometry.attributes.position, uv = f.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 12, p.getZ(i) / 12); } g.add(f);
    const rim = (x, z, a, b) => { const o = this.mesh(slab(a, b, .3, 1.7, .16, [0, 0, 1, 1], [0, 0, 1, 1], 3), this.m.wood), uv = o.geometry.attributes.uv, p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (a > b ? p.getX(i) : p.getZ(i)) / 60 + .3, (a > b ? p.getZ(i) : p.getX(i)) / 60 + p.getY(i) / 60 + .4); o.position.set(x, 0, z); g.add(o); };
    rim(0, -h / 2 - .4, w + 1.6, .8); rim(0, h / 2 + .4, w + 1.6, .8); rim(-w / 2 - .4, 0, .8, h); rim(w / 2 + .4, 0, .8, h); return g;
  }
  box() { const g = new THREE.Group(), b = this.mesh(slab(22, 22, .3, 5, .1), this.m.lid[1]), t = this.mesh(slab(21.9, 21.9, .25, .06, .02), this.m.lid); t.position.y = 4.98; g.add(b, t); return g; }
  book() { const g = new THREE.Group(), b = this.mesh(slab(14.6, 20.6, .15, .3, .04), this.m.pages), t = this.mesh(slab(14.8, 20.9, .15, .05, .015), this.m.cover); t.position.y = .3; g.add(b, t); return g; }
  plate(c, w = 9, h = 2.6) { // 이름표: 접어 세운 두꺼운 종이
    const cv = document.createElement('canvas'); cv.width = 720; cv.height = 208; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const g = new THREE.Group(), m = [new THREE.MeshPhysicalMaterial({ map: t, roughness: .6, clearcoat: .08 }), new THREE.MeshStandardMaterial({ color: '#e9dfc8', roughness: .85 })];
    const f = this.mesh(this.g('pl', () => slab(w, h, .2, .1, .025, [0, 0, 1, 1], [0, 0, 1, 1], 1)), m), b = this.mesh(this.g('pl', () => 0), m[1]); f.rotation.x = .78; f.position.set(0, .95, .6); b.rotation.x = -.78; b.position.set(0, .85, -.95); b.rotation.y = 0; g.add(f, b);
    g.userData.draw = (name, sub, on) => { const k = name + sub + on; if (g.userData.k === k) return; g.userData.k = k; const x = cv.getContext('2d'), C = COLORS[c], lt = c === 3; x.fillStyle = on ? C.c : CREAM; x.fillRect(0, 0, 720, 208); if (!on) { x.fillStyle = C.c; x.fillRect(0, 0, 34, 208); x.strokeStyle = 'rgba(30,38,80,.4)'; } else x.strokeStyle = lt ? 'rgba(30,38,80,.6)' : 'rgba(255,246,226,.85)'; x.lineWidth = 5; x.setLineDash([18, 12]); x.strokeRect(on ? 14 : 48, 14, on ? 692 : 658, 180); x.setLineDash([]); x.fillStyle = on && !lt ? '#fff8ea' : INK; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '100px Title, serif'; x.fillText(name, on ? 44 : 70, 108, 330); x.textAlign = 'right'; x.font = '700 80px Body, sans-serif'; x.fillText(sub, 690, 110, 320); t.needsUpdate = true; this.stage.invalidate(); };
    return g;
  }
  // 바닥에 깔리는 부드러운 접촉 그림자
  contact(w, h, r = .4, blur = .5, a = .42) {
    const k = [w, h, r, blur, a].join(); if (!this.shadowM.has(k)) this.shadowM.set(k, [new THREE.PlaneGeometry(w + blur * 4, h + blur * 4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: new THREE.Vector2(w / 2, h / 2) }, r: { value: r }, b: { value: blur }, a: { value: a } }, vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 p; uniform vec2 s; uniform float r,b,a; void main(){ vec2 q=abs(p)-s+r; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r; gl_FragColor=vec4(.09,.045,.02,a*pow(1.-smoothstep(-b*.4,b*1.6,d),1.6)); }' })]);
    const m = new THREE.Mesh(...this.shadowM.get(k)); m.renderOrder = 1; m.userData.ghost = true; return m;
  }
  // ---- 주사위: 면을 안으로 줄이고 모서리를 이어 둥근 베벨을 만듦
  makeDice() {
    const P = (vs, fs, inset) => {
      const C = fs.map(f => f.reduce((a, i) => a.add(vs[i]), V(0, 0, 0)).divideScalar(f.length)), N = fs.map((f, i) => { const n = vs[f[1]].clone().sub(vs[f[0]]).cross(vs[f[2]].clone().sub(vs[f[0]])).normalize(); if (n.dot(C[i]) < 0) { f.reverse(); n.negate(); } return n; });
      const I = fs.map((f, i) => f.map(v => vs[v].clone().sub(C[i]).multiplyScalar(inset).add(C[i]))), pos = [], nor = [], uv = [], groups = []; const tri = (a, na, b, nb, c, nc, ua = [0, 0], ub = [0, 0], uc = [0, 0]) => { const fl = b.clone().sub(a).cross(c.clone().sub(a)).dot(na.clone().add(nb).add(nc)) < 0; const L = fl ? [[a, na, ua], [c, nc, uc], [b, nb, ub]] : [[a, na, ua], [b, nb, ub], [c, nc, uc]]; for (const [p, n, u] of L) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(...u); } };
      const R = Math.max(...fs[0].map(v => vs[v].distanceTo(C[0])));
      fs.forEach((f, i) => { const up = vs[f[0]].clone().sub(C[i]).normalize(), rt = up.clone().cross(N[i]); const U = p => { const d = p.clone().sub(C[i]); return [.5 + d.dot(rt) / R / 2, .5 + d.dot(up) / R / 2]; }; const s = pos.length / 3; for (let k = 1; k + 1 < f.length; k++) tri(I[i][0], N[i], I[i][k], N[i], I[i][k + 1], N[i], U(I[i][0]), U(I[i][k]), U(I[i][k + 1])); groups.push([s, pos.length / 3 - s, i]); });
      const s = pos.length / 3, at = (i, v) => I[i][fs[i].indexOf(v)]; fs.forEach((f, i) => f.forEach((a, k) => { const b = f[(k + 1) % f.length], j = fs.findIndex((h, q) => q > i && h.includes(a) && h.includes(b)); if (j < 0) return; tri(at(i, a), N[i], at(i, b), N[i], at(j, b), N[j]); tri(at(i, a), N[i], at(j, b), N[j], at(j, a), N[j]); }));
      vs.forEach((v, q) => { const F = fs.map((f, i) => i).filter(i => fs[i].includes(q)), ax = v.clone().normalize(), e = N[F[0]].clone().projectOnPlane(ax).normalize(), h = ax.clone().cross(e); F.sort((a, b) => Math.atan2(N[a].dot(h), N[a].dot(e)) - Math.atan2(N[b].dot(h), N[b].dot(e))); for (let k = 1; k + 1 < F.length; k++) tri(at(F[0], q), N[F[0]], at(F[k], q), N[F[k]], at(F[k + 1], q), N[F[k + 1]]); }); groups.push([s, pos.length / 3 - s, fs.length]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); groups.forEach(x => g.addGroup(...x)); return { g, N, C, up: fs.map((f, i) => vs[f[0]].clone().sub(C[i]).normalize()), fs, pts: new Float32Array(I.flat().flatMap(p => [p.x, p.y, p.z])), normals: N.map(n => n.toArray()) };
    };
    const face = (bg, fg, draw) => new THREE.MeshPhysicalMaterial({ roughness: .36, clearcoat: .25, clearcoatRoughness: .35, map: canvasTex(512, 512, g => { g.scale(2, 2); g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g); }, this.stage) }), body = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .36, clearcoat: .25, clearcoatRoughness: .35 }), num = (g, n, px, y = 136) => { g.font = `700 ${px}px Body, sans-serif`; g.fillText(n, 128, y); };
    const out = {};
    { const s = 1.34, v = [V(s, s, s), V(s, -s, -s), V(-s, s, -s), V(-s, -s, s)], f = [[1, 2, 3], [0, 3, 2], [0, 1, 3], [0, 2, 1]], d = P(v, f, .86); out[4] = { ...d, dirs: v.map(a => a.clone().normalize()), h: s / 3 * Math.sqrt(3), mats: [...f.map((x, i) => { const C = x.reduce((a, q) => a.add(v[q]), V(0, 0, 0)).divideScalar(3), up = v[x[0]].clone().sub(C).normalize(), rt = up.clone().cross(d.N[i]); return face('#f3bd55', '#141a3c', g => x.forEach(q => { const e = v[q].clone().sub(C).normalize(), a = Math.atan2(e.dot(rt), e.dot(up)); g.save(); g.translate(128, 128); g.rotate(a); g.font = '700 82px Body, sans-serif'; g.fillText(q + 1, 0, -47); g.restore(); })); }), body('#e9b049')] }; }
    { const s = 1.3, v = [0, 1, 2, 3, 4, 5, 6, 7].map(i => V(i & 1 ? s : -s, i & 2 ? s : -s, i & 4 ? s : -s)), f = [[2, 3, 7, 6], [0, 1, 3, 2], [1, 5, 7, 3], [0, 2, 6, 4], [4, 5, 7, 6], [0, 4, 5, 1]], d = P(v, f, .82); out[6] = { ...d, dirs: d.N, h: s, mats: [...f.map((_, i) => face('#2f7464', '#fffaf0', g => { g.translate(128, 128); g.rotate(Math.PI / 4); g.translate(-128, -128); num(g, i + 1, 158); if (i === 5) g.fillRect(98, 196, 60, 9); })), body('#2f7464')] }; }
    { const s = 2.3, v = [V(0, s, 0), V(0, -s, 0), V(s, 0, 0), V(-s, 0, 0), V(0, 0, s), V(0, 0, -s)], f = [[1, 3, 5], [0, 2, 5], [1, 2, 4], [0, 3, 4], [1, 2, 5], [0, 3, 5], [1, 3, 4], [0, 2, 4]], d = P(v, f, .86); out[8] = { ...d, dirs: d.N, h: s / Math.sqrt(3), mats: [...f.map((_, i) => face('#b8402f', CREAM, g => { num(g, i + 1, 124, 146); if (i === 5) g.fillRect(100, 196, 56, 8); })), body('#b8402f')] }; }
    out[4].front = out[4].dirs.map((_, i) => out[4].N[out[4].fs.findIndex(f => f.includes(i))].clone().negate()); out[8].front = out[8].up; out[6].front = out[6].up.map((u, i) => u.clone().add(u.clone().cross(out[6].N[i])).normalize());
    const sym = []; for (const p of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) for (let s = 0; s < 8; s++) { const c = p.map((q, i) => { const a = [0, 0, 0]; a[q] = s >> i & 1 ? -1 : 1; return V(...a); }), m = new THREE.Matrix4().makeBasis(...c); if (m.determinant() > 0) sym.push(new THREE.Quaternion().setFromRotationMatrix(m)); }
    for (const k in out) { const D = out[k]; D.sym = sym.filter(q => D.dirs.every(d => D.dirs.some(e => d.clone().applyQuaternion(q).dot(e) > .99))); }
    return out;
  }
  die(k) { const D = this.dieDefs[k], o = this.mesh(D.g, D.mats); o.userData.die = +k; return o; }
  // 멈춘 자세 q에서 윗눈이 v가 되도록 하는 주사위 자체의 대칭 회전
  dieTurn(k, q, v) { const D = this.dieDefs[k]; let b = 0, y = -9; D.dirs.forEach((d, i) => { const t = d.clone().applyQuaternion(q).y; if (t > y) { y = t; b = i; } }); const L = D.sym.filter(s => D.dirs[v - 1].clone().applyQuaternion(s).dot(D.dirs[b]) > .99); return L[Math.floor(Math.random() * L.length)] || new THREE.Quaternion(); }
}
