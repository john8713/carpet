// 게임 중 최소한의 화면 글자: 안내 띠, 행동 단추, 구성품에 붙는 꼬리표, 도구 단추
import * as THREE from '../../vendor/three.js';
import { $, esc } from './dom.js';
const V = new THREE.Vector3(), P = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const TOOLS = [['home', '기본 시점', 'M4 11.5 12 5l8 6.5M6.5 10v9h11v-9'], ['seat', '다른 자리 보기', 'M7 4h10v16H7zM10.3 4v16M13.7 4v16M7 9.3h10M7 14.6h10'], ['combo', '모든 조합', 'M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z'], ['book', '규칙서', 'M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5zm0 0v13'], ['log', '게임 기록', 'M6 4h12v16H6zM9 9h6M9 12.5h6M9 16h3.5'], ['menu', '메뉴', 'M5 7h14M5 12h14M5 17h14']];
const groups = { tag: [], die: [] };
const put = (k, L = []) => { const box = $('#tags'); groups[k].forEach(t => t.el.remove()); groups[k] = L.map(o => { const el = document.createElement('span'); el.className = o.big ? 'tag big' : 'tag'; el.style.setProperty('--c', o.c); el.textContent = o.t; box.append(el); return { ...o, el }; }); };
export const hud = {
  init(on) { $('#tools').innerHTML = TOOLS.map(([k, t, d]) => `<button type="button" data-k="${k}" title="${t}" aria-label="${t}">${P(d)}<span>${t}</span></button>`).join(''); $('#tools').onclick = e => { const b = e.target.closest('button'); b && on(b.dataset.k); }; },
  show(v) { $('#hud').hidden = !v; },
  round(t) { $('#round').textContent = t; },
  prompt(t, s, c) { const p = $('#prompt'); p.style.setProperty('--c', c); $('#p-main').textContent = t; $('#p-sub').textContent = s; },
  // {t, c, off, f} 단추 또는 {step, max, f} 금화 조절
  acts(list = []) {
    const a = $('#acts'), L = list.filter(Boolean), f = document.activeElement?.dataset?.id; a.innerHTML = L.map((b, i) => b.step != null ? `<div class="step"><button type="button" data-d="-1" data-id="dn" aria-label="금화 하나 줄이기" ${b.step <= 0 ? 'disabled' : ''}>−</button><output aria-label="입찰할 금화">${b.step}</output><button type="button" data-d="1" data-id="up" aria-label="금화 하나 늘리기" ${b.step >= b.max ? 'disabled' : ''}>+</button></div>` : `<button type="button" class="btn ${b.c || ''}" data-i="${i}" data-id="b${i}" ${b.off ? 'disabled' : ''}>${esc(b.t)}</button>`).join('');
    if (f) a.querySelector(`[data-id="${f}"]`)?.focus({ preventScroll: true }); a.onclick = e => { const s = e.target.closest('[data-d]'), b = e.target.closest('[data-i]'); if (s) { const o = L.find(x => x.step != null); o.f(o.step + +s.dataset.d); } else if (b) L[b.dataset.i].f(); };
  },
  guide(h, c) { const g = $('#guide'); g.innerHTML = h || ''; g.hidden = !h; if (c) g.style.setProperty('--k', c); },
  labels(L) { put('tag', L); }, dice(L) { put('die', L); }, track() { put('tag'); put('die'); },
  project(stage) { const L = [...groups.tag, ...groups.die]; if (!L.length) return; const c = stage.renderer.domElement, w = c.clientWidth, h = c.clientHeight; const at = []; for (const t of L) { V.set(...t.p()).project(stage.camera); let x = (V.x * .5 + .5) * w, y = (-V.y * .5 + .5) * h; t.w ??= t.el.offsetWidth; if (!t.big) for (const q of at) if (Math.abs(q.x - x) < (q.w + t.w) / 2 + 2 && Math.abs(q.y - y) < 25) y = q.y + 26; at.push({ x, y, w: t.w }); t.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } },
  peek(cell, left) { const p = $('#peek'); if (cell == null) return p.classList.remove('on'); const x = cell % 8, y = cell >> 3, H = 4096 / 715; p.style.backgroundPosition = `${x / 7 * 100}% ${y / (H - 1) * 100}%`; p.classList.toggle('l', !!left); p.classList.add('on'); },
  hush() { $('#banner').classList.remove('on'); },
  banner(t, s = '') { const b = $('#banner'); b.innerHTML = `<b>${esc(t)}</b>${s ? `<span>${esc(s)}</span>` : ''}`; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
};
