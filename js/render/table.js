// 테이블 장면: 규칙이 정한 결과를 구성품의 움직임으로 옮깁니다. 규칙 판단은 하지 않습니다.
import * as THREE from '../../vendor/three.js';
import { Kit, slab, SIZE } from './kit.js';
import { Pieces } from './pieces.js';
import { Marks } from './marks.js';
import { Layout, MAT_Y, BOARD_Y } from './layout.js';
import { tween, wait, ease, speed } from './anim.js';
import { CELL } from '../game/data.js';
import { cloth } from '../game/rules.js';
const rnd = (a, b) => a + (b - a) * Math.random(), V = new THREE.Vector3(), CT = .22;
export class Table {
  constructor(stage, rig, phys, T, glb, snd) {
    Object.assign(this, { stage, rig, phys, snd }); this.kit = new Kit(stage, T, glb); this.pcs = new Pieces(stage, this.kit); this.marks = new Marks(stage); this.uid = 0;
    const m = this.kit.m, tg = slab(250, 190, 7, 3.4, .5, undefined, undefined, 4), p = tg.attributes.position, uv = tg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 116 + .17, -p.getZ(i) / 116 + p.getY(i) / 116 + .31);
    const top = this.kit.mesh(tg, new THREE.MeshStandardMaterial({ map: T.wood, normalMap: T.woodN, normalScale: new THREE.Vector2(.5, .5), roughnessMap: T.woodR, roughness: 1.02, color: '#b8a998' })); top.position.set(0, -3.4, 0); stage.scene.add(top);
    const fl = this.kit.mesh(new THREE.CircleGeometry(520, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4d3b30', roughness: 1 })); fl.position.y = -72; fl.castShadow = false; stage.scene.add(fl); stage.frameShadow({ x0: -62, x1: 62, z0: -58, z1: 50 });
  }
  // ---- 한 판 준비 (이어 하기도 같은 길)
  setup(seats, g, portrait) {
    this.pcs.clear(); this.marks.clear(); for (const k of [...this.phys.bodies.keys()]) this.phys.remove(k); this.seats = seats; const L = this.L = new Layout(seats.length); L.portrait = portrait; L.race = !!g.order; L.order = g.order || null;
    const K = this.kit, add = (m, o) => this.pcs.add(m, o), n = seats.length; this.stalls = []; this.dice = []; this.mine = []; this.bidc = []; this.bidt = null; this.tmp = new Set();
    this.box = add(K.box(), { kind: 'box', home: () => L.box, contact: [22, 22, .3, 1.1, .5] }); this.book = add(K.book(), { kind: 'book', home: () => L.book, contact: [14.6, 20.6, .3, .6, .45] });
    this.help = add(K.card(CELL.help[0], CELL.help[1]), { kind: 'help', home: () => L.help, contact: [6.3, 8.8, .3, .25, .4] }); this.help2 = add(K.card(CELL.help[2], CELL.help[3]), { kind: 'help', home: () => L.help && { ...L.help, z: L.help.z + 9.4 }, contact: [6.3, 8.8, .3, .25, .4] });
    this.bag = add(K.bag(), { kind: 'bag', home: () => L.bag, contact: [7, 7, 3.4, 1.4, .5] }); this.bankM = K.coins(150); this.bank = add(this.bankM, { kind: 'bank', home: () => L.bank, contact: [8.6, 8.6, 4, .6, .3] });
    this.piles = Array.from({ length: 18 }, (_, k) => add(K.card(CELL.spell(k), CELL.backMagic, .32), { kind: 'pile', k, home: () => L.pile(k), contact: [6.3, 8.8, .3, .35, .42] }));
    this.mats = seats.map((s, i) => add(K.mat(s.color), { kind: 'mat', p: i, home: () => L.mat(i), contact: [20, 30, .3, .7, .42] })); this.plates = seats.map((s, i) => add(K.plate(s.color), { kind: 'plate', p: i, home: () => L.plate(i), contact: [8.4, 2.6, .3, .4, .4] }));
    this.screens = seats.map((s, i) => i ? add(K.screen(s.color), { kind: 'screen', p: i, home: () => L.screen(i), contact: [16, 1.4, .3, .8, .4] }) : null); this.cst = seats.map((s, i) => { if (!i) return null; const m = K.coins(30), q = add(m, { kind: 'coins', p: i, home: () => L.coins(i), contact: [6, 2, 1, .4, .35] }); q.m = m; return q; });
    this.dish = add(K.dish(), { kind: 'dish', home: () => L.dish, contact: [15, 15, 7.4, .8, .5] }); this.makeTray(); this.tiles = seats.map(() => Array(12).fill(null)); this.cards = seats.map(() => []); this.items = seats.map(() => []);
    this.board = null; this.pawns = []; this.nb = 0; if (L.race) { this.addBoard(); this.addPawns(g); } this.statics();
  }
  makeTray() { const t = this.L.tray; this.tray?.remove(); this.tray = this.pcs.add(this.kit.tray(t.w, t.h), { kind: 'tray', home: () => this.L.tray, contact: [t.w + 1.6, t.h + 1.6, .4, .9, .5] }); }
  addBoard() { this.board = this.pcs.add(this.kit.board(), { kind: 'board', home: () => this.L.board, contact: [50.8, 50.8, .5, 1, .5] }); }
  pawnHome(i) { return () => { const g = this.g, at = g.ps.filter(p => p.pos === g.ps[i].pos).map(p => p.id); return this.L.track(g.ps[i].pos, at.indexOf(i), at.length); }; }
  addPawns(g) { this.g = g; this.pawns = this.seats.map((s, i) => this.pcs.add(this.kit.pawn(s.color), { kind: 'pawn', p: i, home: this.pawnHome(i), contact: [1.9, 1.9, .95, .35, .5] })); }
  statics() {
    const L = this.L, S = [{ x: 0, y: -2, z: 0, hx: 130, hy: 2, hz: 100 }], t = L.tray, d = L.dish; if (L.board) S.push({ ...L.board, y: BOARD_Y / 2, hx: 25.4, hy: BOARD_Y / 2, hz: 25.4 }); this.seats.forEach((_, i) => { const m = L.mat(i); S.push({ x: m.x, z: m.z, y: .15, hx: 10, hy: .15, hz: 15 }); });
    S.push({ x: t.x, z: t.z, y: .15, hx: t.w / 2, hy: .15, hz: t.h / 2, r: .25 }); for (const [x, z, a, b] of [[0, -t.h / 2 - .4, t.w / 2 + .8, .4], [0, t.h / 2 + .4, t.w / 2 + .8, .4], [-t.w / 2 - .4, 0, .4, t.h / 2], [t.w / 2 + .4, 0, .4, t.h / 2]]) S.push({ x: t.x + x, z: t.z + z, y: .85, hx: a, hy: .85, hz: b });
    if (d) { S.push({ x: d.x, z: d.z, y: .17, hx: 7.1, hy: .17, hz: 7.1 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; S.push({ x: d.x + Math.sin(a) * 7.7, z: d.z + Math.cos(a) * 7.7, y: .64, hx: 1.6, hy: .64, hz: .25, yaw: a }); } } this.phys.setStatics(S);
  }
  // 저장된 상태를 움직임 없이 그대로 펼침
  sync(g) {
    this.g = g; g.ps.forEach((p, i) => { p.b.forEach((t, j) => { if (t != null && !this.tiles[i][j]) this.tiles[i][j] = this.addTile(t, i, j); }); });
    if (!g.order && g.phase !== 'setup') { this.openStalls(g.market.length, g.shop); g.market.forEach((t, i) => { if (t != null) { const s = this.stalls[i]; s.t = t; s.p = this.good(t, g.shop, i); s.p.put(s.p.home()); } }); } if (!g.order) this.fillDish(g.ps[0].coins, true); this.nb = Math.min(150, g.ps.reduce((a, p) => a + 30 - p.coins, 0)); this.drawBank(); g.ps.forEach((p, i) => i && this.setCoins(i, p.coins));
  }
  addTile(t, i, j, from) { const wob = rnd(-.018, .018), q = this.pcs.add(this.kit.tile(t), { kind: 'tile', t, p: i, j, home: () => ({ ...this.L.cell(i, j), yaw: this.L.seat(i).yaw + wob }), contact: [5.08, 5.08, .3, .22, .45] }); if (from) q.put(from); return q; }
  setCards(i, spells, items, off = []) { // 카드 목록에 맞춰 없는 카드만 만들어 놓음
    const all = [...spells.map(k => ['s', k]), ...items.map(a => ['a', a])], had = this.cards[i], next = all.map(([y, k]) => had.find(c => c.y === y && c.k === k) || this.newCard(i, y, k)); had.filter(c => !next.includes(c)).forEach(c => c.remove()); this.cards[i] = next; return next.filter(c => !had.includes(c));
  }
  newCard(i, y, k) { const c = this.pcs.add(y === 's' ? this.kit.card(CELL.spell(k), CELL.backMagic) : this.kit.card(CELL.item(k), k === 8 ? CELL.backGift : CELL.backItem), { kind: 'card', p: i, y, k, th: .045, contact: [6.3, 8.8, .3, .22, .4] }); c.home = () => { const L = this.cards[i]; return { ...this.L.card(i, Math.max(0, L.indexOf(c)), L.length), flip: this.L.race && y === 's' && !this.g.ps[i].fx.includes(k) }; }; c.put(c.home()); return c; }
  settle(i, o) { return Promise.all(this.cards[i].filter(c => !c.show).map(c => c.go({ dur: .35, arc: .6, ...o }))); }

  // ---- 금화
  fillDish(n, now) { const d = this.L.dish; for (const c of this.mine) { this.phys.remove(c.key); c.remove(); } this.mine = []; if (!d) return; for (let i = 0; i < n; i++) { const c = this.newCoin(); this.dropCoin(c, now ? .3 + (i % 10) * .3 : 5 + i * .55, i); } if (now) this.stage.invalidate(); }
  newCoin() { const m = this.kit.coin(); m.position.y = -CT / 2; const c = this.pcs.add(m, { kind: 'coin', key: 'coin' + ++this.uid }); this.mine.push(c); return c; }
  dropCoin(c, y = 5, i = Math.random() * 9, v) { const d = this.L.dish; if (!d) return c.remove(); if (y != null) { const a = i * 2.4, r = 1 + (i * 1.7 % 4.3); c.o.position.set(d.x + Math.cos(a) * r, .5 + y, d.z + Math.sin(a) * r); } c.free = true; c.o.visible = true; const p = c.o.position; const b = this.phys.add(c.key, { t: 'cyl', h: CT, r: .97 }, { x: p.x, y: p.y, z: p.z }, { den: 4, f: .5, r: .18, ad: 1.6, q: c.o.quaternion }); if (b && v) b.setLinvel({ x: v.x, y: v.y, z: v.z }, true); if (!b) c.put({ x: p.x, z: p.z, y: .45 }); }
  grabCoin() { let b = null; for (const c of this.mine) if (c.free && !c.held && (!b || c.o.position.y > b.o.position.y)) b = c; return b; }
  hold(c) { this.phys.remove(c.key); c.free = false; }
  bidPos(i, j, k) { const b = this.L.bid(i, this.stalls.length, this.shop, j); return { ...b, y: CT / 2 + .003 + CT * k }; }
  // 내 입찰: 고른 자리 앞에 금화를 쌓고 맨 위에 번호 토큰을 올림
  showBid(pick, bet) {
    if (pick < 0) { for (const c of this.bidc) this.back(c); this.bidc = []; this.bidt?.remove(); this.bidt = null; return; } const move = this.bidAt !== pick; this.bidAt = pick;
    while (this.bidc.length > bet) this.back(this.bidc.pop()); if (move) this.bidc.forEach((c, k) => c.to(this.bidPos(pick, 0, k), { dur: .35, arc: 2 }));
    while (this.bidc.length < bet) { const c = this.grabCoin(); if (!c) break; this.hold(c); const k = this.bidc.length; c.kind = 'bidcoin'; this.bidc.push(c); c.to(this.bidPos(pick, 0, k), { dur: .34, arc: 4, delay: Math.min(.4, .02 * k) }).then(() => this.snd.play('coin', .5)); }
    if (!this.bidt || this.bidt.n !== pick + 1) { this.bidt?.remove(); const L = this.L, from = L.plate(0); this.bidt = this.pcs.add(this.kit.token(pick + 1, this.seats[0].color), { kind: 'bidtoken', n: pick + 1 }); this.bidt.put({ x: from.x - 5, y: .1, z: from.z - 1 }); } this.bidt.to({ ...this.L.bid(pick, this.stalls.length, this.shop, 0), y: CT * bet + .004 }, { dur: .32, arc: 2 });
  }
  async back(c) { const d = this.L.dish; if (!d) return c.remove(); c.kind = 'coin'; await c.to({ x: d.x + rnd(-3, 3), y: 3.4, z: d.z + rnd(-3, 3) }, { dur: .4, arc: 3 }); this.dropCoin(c, null); }
  setCoins(i, n) { const q = this.cst[i]; if (!q) return; const M = new THREE.Matrix4(); q.m.count = n; for (let k = 0; k < n; k++) { M.makeRotationY(k * 1.7); M.setPosition(Math.floor(k / 10) * 2.12 - 2.1 + Math.sin(k * 3.1) * .05, (k % 10) * CT, Math.cos(k * 2.3) * .05); q.m.setMatrixAt(k, M); } q.m.instanceMatrix.needsUpdate = true; this.stage.invalidate(); }
  drawBank() { const M = new THREE.Matrix4(); this.bankM.count = this.nb; for (let k = 0; k < this.nb; k++) { const s = k % 16; M.makeRotationY(k); M.setPosition((s % 4) * 2.1 - 3.15 + Math.sin(k * 5) * .07, Math.floor(k / 16) * CT, Math.floor(s / 4) * 2.1 - 3.15 + Math.cos(k * 4) * .07); this.bankM.setMatrixAt(k, M); } this.bankM.instanceMatrix.needsUpdate = true; }
  async pay(list) { const b = this.L.bank || { x: -60, z: 0 }; await Promise.all(list.map((c, k) => c.to({ x: b.x + rnd(-2, 2), y: 1.5, z: b.z + rnd(-2, 2) }, { dur: .6, arc: 7, delay: k * .05 }).then(() => { this.snd.play('coin', .35); c.remove(); this.mine = this.mine.filter(x => x !== c); this.nb++; this.drawBank(); }))); }

  // ---- 시장
  openStalls(n, shop) { this.shop = shop; this.stalls.forEach(s => s.spot.remove()); this.stalls = Array.from({ length: n }, (_, i) => ({ i, t: null, p: null, spot: this.pcs.add(this.kit.spot(i), { kind: 'spot', i, home: () => { const s = this.L.stall(i, n, shop); return { x: s.x, z: s.z + s.spot }; }, contact: [5.08, 5.08, .3, .2, .42] }) })); }
  good(t, shop, i) { const S = SIZE[shop ? 'card' : 'tile'], n = this.stalls.length, q = this.pcs.add(shop ? this.kit.card(CELL.item(t), t === 8 ? CELL.backGift : CELL.backItem) : this.kit.tile(t), { kind: 'good', i, t, shop, th: shop ? .045 : 0, contact: [S[0], S[1], .3, .22, .45] }); q.home = () => { const s = this.L.stall(i, n, shop); return { x: s.x, z: s.z, y: .002 }; }; return q; }
  async discard() { const L = this.stalls.filter(s => s.p); await Promise.all(L.map(s => { const p = s.p, b = this.L.box; s.p = null; return p.to({ x: b.x, y: 6, z: b.z }, { dur: .55, arc: 6 }).then(() => p.remove()); })); }
  async deal(market, shop) {
    await this.discard(); if (this.stalls.length !== market.length || this.shop !== shop) this.openStalls(market.length, shop);
    if (shop) { await this.shuffleDeck(); await Promise.all(market.map(async (t, i) => { const s = this.stalls[i], d = this.L.deck; s.t = t; s.p = this.good(t, true, i); s.p.put({ ...d, y: .5, flip: true }); s.p.o.visible = false; await s.p.go({ dur: .62, arc: 6, delay: i * .2, onStart: () => this.snd.play('draw') }); this.snd.play('place', .8); })); return; }
    const b = this.L.bag; this.snd.play('soft', .8); this.shake(); await Promise.all(market.map(async (t, i) => { const s = this.stalls[i]; s.t = t; s.p = this.good(t, false, i); s.p.put({ x: b.x, y: 8, z: b.z, yaw: rnd(-1, 1) }); s.p.o.visible = false; await s.p.go({ dur: .55, arc: 5, delay: .1 + i * .11, onStart: () => this.snd.play('slide', .5) }); this.snd.play('place', .8); }));
  }
  shake() { const o = this.bag.in; tween(.5, (_, k) => { o.rotation.z = Math.sin(k * 26) * .10 * (1 - k); this.stage.invalidate(); }); }
  async shuffleDeck() { // 골동품 더미를 둘로 나눠 섞기
    if (this.deckc) return; const d = this.L.deck, C = this.deckc = Array.from({ length: 8 }, (_, k) => this.pcs.add(this.kit.card(CELL.backItem, CELL.backItem), { kind: 'deck', contact: [6.3, 8.8, .3, .2, .3] }).put({ ...d, y: .05 * k })); this.snd.play('riffle', .8);
    for (let r = 0; r < 2; r++) { await Promise.all(C.map((c, k) => c.to({ x: d.x + (k % 2 ? 3.8 : -3.8), z: d.z, y: .05 * (k >> 1), yaw: k % 2 ? .12 : -.12 }, { dur: .22, arc: .8, delay: k * .012 }))); await Promise.all(C.map((c, k) => c.to({ ...d, y: .05 * k }, { dur: .24, arc: .5, delay: k * .02 }))); }
  }
  thinDeck(n) { while (this.deckc && this.deckc.length > n) this.deckc.pop().remove(); }
  // ---- 입찰 공개
  async lowerScreens(ids, down) { this.snd.play(down ? 'thud' : 'slide', .6); await Promise.all(ids.filter(Boolean).map((i, k) => { const s = this.screens[i], h = s.home(); return s.to(down ? { ...h, tilt: -1.5, y: .62, z: h.z - 1 } : h, { dur: .45, arc: .4, delay: k * .06 }); })); }
  async showBids(bids, slots) { // 상대의 금화 더미와 번호 토큰이 시장으로 나옴
    this.stacks = new Map(); await Promise.all(bids.map(async b => { if (!b.id) { this.stacks.set(0, { c: this.bidc, t: this.bidt }); return; } const h = this.L.coins(b.id), c = []; this.stacks.set(b.id, { c }); this.setCoins(b.id, this.g.ps[b.id].coins - b.bet);
      const mk = (m, k) => { const q = this.pcs.add(m, { kind: 'bidx' }); q.put({ x: h.x, y: 1 + k * .1, z: h.z }); return q; }; const t = mk(this.kit.token(b.i + 1, this.seats[b.id].color), 0), J = []; this.stacks.get(b.id).t = t; J.push(t.to({ ...this.L.bid(b.i, this.stalls.length, this.shop, slots.get(b.id)), y: CT * b.bet + .004 }, { dur: .55, arc: 5, delay: .1 + .025 * b.bet }));
      for (let k = 0; k < b.bet; k++) { const m = this.kit.coin(); m.position.y = -CT / 2; const q = mk(m, k); c.push(q); J.push(q.to(this.bidPos(b.i, slots.get(b.id), k), { dur: .5, arc: 5, delay: .025 * k })); } await Promise.all(J); this.snd.play('coin', .6); }));
  }
  async clearBids(wins, bids) { // 낙찰자는 은행에 내고, 나머지는 돌려받음
    await Promise.all(bids.map(async b => { const s = this.stacks?.get(b.id); if (!s) return; const won = wins.some(w => w.id === b.id); if (s.t) { s.t.to({ ...this.L.plate(b.id), y: .2 }, { dur: .45, arc: 3 }).then(() => s.t.remove()); } if (b.id === 0) { this.bidc = []; this.bidt = null; } if (won) return this.pay(s.c); if (!b.id) { s.c.forEach(c => this.back(c)); return; } const h = this.L.coins(b.id); await Promise.all(s.c.map((c, k) => c.to({ x: h.x, y: .6, z: h.z }, { dur: .45, arc: 4, delay: k * .02 }).then(() => c.remove()))); this.setCoins(b.id, this.g.ps[b.id].coins); })); this.stacks = null;
  }
  // 천이 자리에 놓임. from: 시장에서 가져온 조각
  async lay(i, j, t, from) { let q = from; if (q) { q.kind = 'tile'; q.p = i; q.j = j; q.mute = false; q.wob = rnd(-.018, .018); q.home = () => ({ ...this.L.cell(i, j), yaw: this.L.seat(i).yaw + q.wob }); } else { const b = this.L.bag || { x: 0, z: 0 }; q = this.addTile(t, i, j, { x: b.x, y: 7, z: b.z }); } this.tiles[i][j] = q; await q.go({ dur: i ? .6 : .3, arc: i ? 6 : 1 }); this.snd.play('place'); }
  // 카메라 앞으로 카드를 들어 보여 줌
  front(side = 0, k = .5) { const c = this.stage.camera, h = 2 * Math.tan(c.fov * Math.PI / 360), d = Math.max(8.8 / (k * h), 6.6 / (.72 * h * c.aspect)), r = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion), b = new THREE.Vector3(0, 0, 1).applyQuaternion(c.quaternion); const p = c.position.clone().addScaledVector(b, -d).addScaledVector(r, side).addScaledVector(u, .5); return { x: p.x, y: p.y, z: p.z, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, b, u.negate())) }; }
  lit(c, on) { c.mesh.receiveShadow = c.mesh.castShadow = on; }
  async present(c, sec = 1.2, side = 0) { c.show = true; this.lit(c, false); await c.to(this.front(side), { dur: .7, arc: 0 }); await wait(sec); c.show = false; this.lit(c, true); await c.go({ dur: .6, arc: 1 }); this.snd.play('place', .7); }

  // ---- 주사위. defs: [{slot, k(면 수), v(나올 눈)}]
  async roll(defs, o = {}) {
    const z = this.L.tray, K = this.kit; for (const d of defs) { this.dice[d.slot]?.remove(); this.dice[d.slot] = null; } const extra = this.dice.filter(d => d && d.o.visible).map(d => ({ x: d.o.position.x, y: 1.2, z: d.o.position.z, hx: 1.6, hy: 1.6, hz: 1.6 }));
    const D = defs.map(d => K.dieDefs[d.k]), zone = { x: z.x, z: z.z, w: z.w - .6, h: z.h - .6, y: .3 }, R = this.phys.simulateDice(D, zone, { ...o, extra }), P = defs.map(d => { const p = this.pcs.add(K.die(d.k), { kind: 'die', slot: d.slot, contact: [2.5, 2.5, .9, .45, .4] }); this.dice[d.slot] = p; return p; });
    if (R) { const last = R.frames.at(-1), q = new THREE.Quaternion(), a = new THREE.Vector3(); P.forEach((p, i) => { q.set(...last[i].slice(3)); p.mesh.quaternion.copy(K.dieTurn(defs[i].k, q, defs[i].v)); }); let h = 0; const T = R.frames.length * R.dt;
      await tween(T, (_, k) => { const f = k * (R.frames.length - 1), n = Math.min(R.frames.length - 2, Math.floor(f)), e = f - n; while (R.hits[h] && R.hits[h][0] <= k * T) this.snd.play('dice', .3 + R.hits[h++][1] * .7); P.forEach((p, i) => { const A = R.frames[n][i], B = R.frames[n + 1][i]; p.o.visible = true; p.o.position.set(A[0], A[1], A[2]).lerp(a.set(B[0], B[1], B[2]), e); p.o.quaternion.set(...A.slice(3)).slerp(q.set(...B.slice(3)), e); p.ground = .3; p.shadow(); }); this.stage.invalidate(); }, ease.lin); }
    else P.forEach((p, i) => { p.o.position.set(z.x, 1, z.z); p.mesh.quaternion.copy(K.dieTurn(defs[i].k, new THREE.Quaternion(), defs[i].v)); });
    await wait(.12); await Promise.all(P.map((p, i) => this.tidy(p, defs[i], o.n))); this.snd.play('tap', .4);
  }
  // 멈춘 주사위를 숫자가 바로 보이게 돌려 나란히 놓음
  tidy(p, d, n = 2) { const D = this.kit.dieDefs[d.k], q = p.o.quaternion.clone().multiply(p.mesh.quaternion), t = this.dieSlot(d.slot, n); const top = D.dirs[d.v - 1].clone().applyQuaternion(q); q.premultiply(new THREE.Quaternion().setFromUnitVectors(top, V.set(0, 1, 0).clone())); const f = D.front[d.v - 1].clone().applyQuaternion(q), y = Math.atan2(-f.x, -f.z); const qq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -y).multiply(q); p.val = d.v; return p.to({ ...t, y: .3 + D.h, q: qq.multiply(p.mesh.quaternion.clone().invert()) }, { dur: .34, arc: .5 }).then(() => { p.ground = .3; p.shadow(); }); }
  dieSlot(s, n) { const z = this.L.tray, g = n > 3 ? 2.6 : n > 2 ? 4.3 : 5.4; return { x: z.x + (s - (n - 1) / 2) * g, z: z.z + (n > 3 ? s % 2 ? 2.4 : -2.4 : 0) }; }
  // 굴리기 전에 이번 차례 주사위를 판 위에 올려 둠. 0은 5로 고정된 자리(번호 토큰)
  readyDice(kinds) { this.clearDice(); kinds.forEach((k, s) => { const t = this.dieSlot(s, 2); if (!k) { const p = this.pcs.add(this.kit.token(5, this.seats[this.g.id].color), { kind: 'fixed', slot: s, contact: [1.8, 1.8, .9, .2, .4] }); p.put({ ...t, y: .3 }); this.dice[s] = p; return; } const D = this.kit.dieDefs[k], p = this.pcs.add(this.kit.die(k), { kind: 'die', slot: s, contact: [2.5, 2.5, .9, .45, .4] }); this.dice[s] = p; const q = new THREE.Quaternion().setFromUnitVectors(D.dirs[k - 1], V.set(0, 1, 0).clone()), f = D.front[k - 1].clone().applyQuaternion(q); q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(-f.x, -f.z))); p.put({ ...t, y: .3 + D.h, q }); p.ground = .3; p.shadow(); }); }
  clearDice() { this.dice.forEach(d => d?.remove()); this.dice = []; }

  // ---- 경주로 전환
  async toRace(g, shifted) {
    this.g = g; const L = this.L; for (const c of this.mine) { this.phys.remove(c.key); } this.clearDice(); const old = this.mine; this.mine = []; const out = [this.dish, this.bag, this.bank, this.help, this.help2, ...this.cst, ...this.screens, ...this.stalls.flatMap(s => [s.spot, s.p]), ...(this.deckc || []), ...old].filter(Boolean); const b = L.box; this.snd.play('slide');
    await Promise.all(out.map((p, i) => p.to({ x: b.x + rnd(-3, 3), y: 5, z: b.z + rnd(-3, 3) }, { dur: .75, arc: 9, delay: (i % 14) * .02 }).then(() => p.remove()))); this.stalls = []; this.deckc = null; this.dish = this.bag = this.bank = this.help = this.help2 = null; this.screens = []; this.cst = [];
    L.race = true; L.order = g.order; const mv = [...this.mats, ...this.plates, ...this.tiles.flat().filter(Boolean), ...this.cards.flat(), ...this.piles, this.box, this.book]; this.tray.remove(); this.tray = null; this.makeTray(); const th = this.tray.home(); this.tray.put({ ...th, x: th.x + 50 }); this.tray.go({ dur: .9, arc: 1 }); mv.forEach(p => p.go({ dur: .95, arc: p.kind === 'card' ? 3 : .4 })); this.statics(); shifted?.(); await wait(.55);
    this.addBoard(); const h = this.board.home(); this.board.put({ ...h, y: 26, z: h.z - 30, tilt: -.5 }); await this.board.go({ dur: .9, arc: 2 }); this.snd.play('thud'); this.addPawns(g); await Promise.all(this.pawns.map((p, i) => { const s = p.home(); p.put({ ...s, y: 14 }); p.o.visible = false; return p.to(s, { dur: .5, arc: 0, e: ease.in, delay: i * .12 }).then(() => this.snd.play('knock')); }));
  }
  async walk(i, from, to, onStep) { // 말이 한 칸씩 통통 뛰어감
    const p = this.pawns[i], n = to - from; if (n <= 0) { await p.go({ dur: .3, arc: .5 }); return; } const d = Math.max(.13, .27 - n * .008); for (let k = from + 1; k <= to; k++) { await p.to(k === to ? p.home() : this.L.track(k), { dur: d, arc: 1.1, e: ease.lin }); this.snd.play('knock', .55); onStep?.(k); } this.crowd(i);
  }
  crowd(not) { this.pawns.forEach((p, i) => { if (i !== not) { const h = p.home(); if (Math.hypot(h.x - p.o.position.x, h.z - p.o.position.z) > .1) p.go({ dur: .25, arc: .4 }); } }); }
  async swap(a, b) { await Promise.all([this.pawns[a].go({ dur: .9, arc: 7 }), this.pawns[b].go({ dur: .9, arc: 4 })]); this.snd.play('knock'); this.crowd(); }
  async useCard(i, a, mine) { const c = this.cards[i].find(x => x.y === 'a' && x.k === a); if (!c) return; this.cards[i] = this.cards[i].filter(x => x !== c); c.show = true; this.lit(c, false); this.snd.play('fan'); await c.to(this.front(), { dur: .55, arc: 0 }); await wait(mine ? .7 : 1.1); const b = this.L.box; await c.to({ x: b.x, y: 6, z: b.z }, { dur: .5, arc: 2 }); c.remove(); this.settle(i); }

  relayout(portrait) { this.L.portrait = portrait; this.makeTray(); this.statics(); for (const p of this.pcs.list) { if (p.show) continue; if (p.home) p.put(p.home()); } }
  update(dt) {
    this.pcs.update(dt); this.marks.update(dt); if (this.phys.update(dt, (k, t, q) => { const c = this.mine.find(c => c.key === k); if (c) { c.o.position.set(t.x, t.y, t.z); c.o.quaternion.set(q.x, q.y, q.z, q.w); } })) this.stage.invalidate();
  }
}
