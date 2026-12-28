// 자리 배치(단위 cm, x 오른쪽, z 앞쪽). 가로 화면과 세로 화면, 짜기와 경주 단계마다 자리가 다릅니다.
import { TRACK } from '../game/data.js';
import { SIZE } from './kit.js';
export const MAT_Y = SIZE.mat[2], BOARD_Y = SIZE.board[2];
export class Layout {
  constructor(n) { this.n = n; this.portrait = false; this.race = false; this.order = null; }
  get bounds() { return this.race ? this.portrait ? { x0: -25.8, x1: 25.8, z0: -36, z1: 41 } : { x0: -33.6, x1: 43, z0: -28, z1: 27.6 } : this.portrait ? { x0: -19.5, x1: 19.5, z0: -25, z1: 49 } : { x0: -35, x1: 30, z0: -11.4, z1: 30.6 }; }
  seat(p) {
    if (!p) return this.race ? this.portrait ? { x: -40, z: 32, yaw: 0 } : { x: -47, z: 12, yaw: 0 } : this.portrait ? { x: -8.6, z: 23.6, yaw: 0 } : { x: -17, z: 14, yaw: 0 };
    const m = this.n - 1, k = p - 1 - (m - 1) / 2; return { x: k * (this.portrait ? 23 : 24.4) + (this.portrait ? 0 : this.race ? -8 : -2), z: this.race ? this.portrait ? -56 : -47 : this.portrait ? -48 : -31, yaw: Math.PI };
  }
  local(p, x, z, y = 0, yaw = 0) { const s = this.seat(p), c = Math.cos(s.yaw), n = Math.sin(s.yaw); return { x: s.x + x * c + z * n, z: s.z - x * n + z * c, y, yaw: s.yaw + yaw }; }
  mat(p) { return { ...this.seat(p), y: 0 }; }
  cell(p, i) { return this.local(p, -5.5 + 5.5 * (i % 3), -8.25 + 5.5 * Math.floor(i / 3), MAT_Y); }
  cellAt(x, z) { const s = this.seat(0), c = Math.round((x - s.x + 5.5) / 5.5), r = Math.round((z - s.z + 8.25) / 5.5); if (c < 0 || c > 2 || r < 0 || r > 3) return -1; return Math.hypot(x - s.x - (-5.5 + 5.5 * c), z - s.z - (-8.25 + 5.5 * r)) < 3.7 ? r * 3 + c : -1; }
  card(p, k, n) {
    if (p) return { ...this.local(p, -7.5 + Math.min(5, 15 / Math.max(1, n - 1)) * k, 20.2, .02 + .05 * k) };
    if (this.race) return this.portrait ? { x: 3.5 + (k % 4) * 6.45, z: 25.2 + 9.2 * Math.floor(k / 4), y: .01 } : { x: 25.6 + 6.75 * (k % 3), z: 5 + 9.2 * Math.floor(k / 3), y: .01 };
    if (this.portrait) { const s = Math.min(6.6, 31 / Math.max(1, n - 1)); return { x: -16 + s * k, z: 44.2, y: .02 + .05 * k }; } const s = Math.min(9.1, 20.4 / Math.max(1, n - 1)); return { x: -31.6, z: 4 + s * k, y: .02 + .05 * k };
  }
  stall(i, n, shop) {
    if (this.portrait) { if (shop) return { x: (i - (n - 1) / 2) * 8.6, z: -7, spot: -7.2, bid: 6.4 }; const r = n > 4 ? Math.floor(i / 3) : 0, m = n > 4 ? r ? n - 3 : 3 : n, c = n > 4 ? i % 3 : i; return { x: (c - (m - 1) / 2) * (m > 3 ? 9.4 : 11.6), z: n > 4 ? r ? 1.4 : -13 : -7, spot: -4.3, bid: 4 }; }
    return { x: 12.6 + (i - (n - 1) / 2) * (shop ? 8.2 : 6.2), z: shop ? 4.6 : 4, spot: shop ? -7.1 : -5.4, bid: shop ? 6 : 4.4 };
  }
  bid(i, n, shop, j) { const s = this.stall(i, n, shop); return { x: s.x + [-1.15, 1.15, 0, -2.3, 2.3][j], z: s.z + s.bid + [0, 0, 1.95, 1.95, 1.95][j], y: 0 }; }
  get dish() { return this.race ? null : this.portrait ? { x: 10.6, z: 16.6 } : { x: 3.8, z: 20.6 }; }
  get tray() { return this.race ? this.portrait ? { x: -12.5, z: 29, w: 23, h: 14 } : { x: 32.4, z: -11, w: 18.5, h: 14 } : this.portrait ? { x: 10.6, z: 32, w: 14, h: 10.5 } : { x: 21.6, z: 20.4, w: 15, h: 12.6 }; }
  get bag() { return this.race ? null : this.portrait ? { x: -27, z: -10 } : { x: -41.6, z: 7 }; }
  get bank() { return this.race ? null : this.portrait ? { x: 27, z: -10 } : { x: 36.4, z: 15.5 }; }
  get deck() { return this.portrait ? { x: 28, z: 4 } : { x: 37, z: 1 }; }
  pile(k) { return this.portrait ? { x: 36 + 7 * (k % 3), z: -8 + 9.4 * Math.floor(k / 3) } : { x: (this.race ? 58 : 45) + 7 * (k % 3), z: -9 + 9.4 * Math.floor(k / 3) }; }
  get box() { return this.portrait ? { x: -46, z: -14, yaw: .1 } : this.race ? { x: -76, z: -14, yaw: .12 } : { x: -66, z: -8, yaw: .12 }; }
  get book() { return this.portrait ? { x: -32, z: 14, yaw: -.08 } : this.race ? { x: -72, z: 16, yaw: -.08 } : { x: -53, z: 24, yaw: -.08 }; }
  get help() { return this.race ? null : this.portrait ? null : { x: -39.8, z: 18, yaw: .04 }; }
  screen(p) { if (this.race) return null; const s = this.seat(p); return { x: s.x, z: s.z + (this.portrait ? 19 : 18.6) }; }
  plate(p) {
    if (this.race) { const k = this.order ? this.order.indexOf(p) : p; return { x: (this.portrait ? 0 : -8) + (k - (this.n - 1) / 2) * 10, z: this.portrait ? -33.6 : -26 }; }
    if (!p) return this.portrait ? { x: 10.6, z: 7.2 } : { x: -17, z: 30.8 }; const s = this.seat(p); return this.portrait ? { x: (p - 1 - (this.n - 2) / 2) * 9.6, z: -22.5 } : { x: s.x - 3.6, z: s.z + 23.2 };
  }
  coins(p) { if (this.race) return null; const a = this.plate(p); return this.portrait ? { x: this.seat(p).x, z: this.seat(p).z + 21.6 } : { x: a.x + 8.2, z: a.z - .3 }; }
  get board() { return this.race ? { x: this.portrait ? 0 : -8, z: this.portrait ? -5 : 2 } : null; }
  track(i, k = 0, n = 1) { const b = this.board || { x: 0, z: 0 }, [x, z] = TRACK[Math.min(70, i)], a = k / n * 6.283 - 1.57, r = n > 1 ? 1.15 : 0; return { x: b.x + x + r * Math.cos(a), z: b.z + z + r * Math.sin(a) * .8, y: BOARD_Y }; }
}
