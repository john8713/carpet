export const $ = (s, e = document) => e.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// 받침에 맞춰 조사 붙이기: josa('나리', '이/가')
export function josa(w, pair) { const [a, b] = pair.split('/'), c = w.charCodeAt(w.length - 1); let f = false; if (c >= 0xAC00 && c <= 0xD7A3) f = (c - 0xAC00) % 28 > 0; else if (/[0-9]/.test(w.at(-1))) f = '013678'.includes(w.at(-1)); return w + (f ? a : b); }
export const store = { get(k, d = null) { try { return JSON.parse(localStorage.getItem('mc3d.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mc3d.' + k, JSON.stringify(v)); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem('mc3d.' + k); } catch {} } };
let tt; export function toast(m, ms = 2000) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); }
export function modal(html, cls = '') { const m = $('#modal'); m.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true">${html}</div>`; m.onclick = e => { if (e.target === m || e.target.closest('.x')) closeModal(); }; m.firstChild.querySelector('.x')?.focus(); return m.firstChild; }
export function closeModal() { const m = $('#modal'); m.innerHTML = ''; const f = m.done; m.done = null; f?.(); }
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal .x')) closeModal(); });
export const seg = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
export function onSeg(root, f) { root.addEventListener('click', e => { const b = e.target.closest('.seg button'); if (!b) return; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.parentNode.dataset.seg, b.dataset.v); }); }
