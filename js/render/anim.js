// 움직임 도구: 게임 시계, 기다리기, 값 트윈. 진행 속도 설정이 여기에만 적용됩니다.
export const ease = { io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out: t => 1 - (1 - t) ** 3, in: t => t * t, lin: t => t };
export const speed = { v: 1 };
let now = 0, waits = []; const runs = new Set();
export const wait = s => new Promise(r => waits.push([now + s, r]));
export function tween(dur, fn, e = ease.io, delay = 0) { return new Promise(res => runs.add({ t: -delay, dur, fn, e, res })); }
export function advance(dt) {
  const d = dt * speed.v; now += d;
  if (waits.length) { const w = waits.filter(x => x[0] <= now); if (w.length) { waits = waits.filter(x => x[0] > now); w.forEach(x => x[1]()); } }
  for (const r of runs) { r.t += d; if (r.t < 0) continue; const k = Math.min(1, r.t / r.dur); r.fn(r.e(k), k); if (k >= 1) { runs.delete(r); r.res(); } }
  return runs.size > 0;
}
export function clearAnim() { waits = []; runs.clear(); }
