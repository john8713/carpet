// 규칙서 열람: 넓은 화면은 두 쪽, 좁은 화면은 한 쪽씩
import { $, modal, closeModal } from './dom.js';
import { snd } from './audio.js';
const N = 16;
export function openBook(page = 1) {
  const wide = innerWidth > innerHeight * 1.15; let p = wide && page > 1 ? page - page % 2 : page; const el = modal('', 'book'), img = i => `<img src="assets/book/${String(i).padStart(2, '0')}.webp" alt="규칙서 ${i}쪽">`;
  const show = () => { const two = wide && p > 1 && p < N; el.innerHTML = `<div class="pages">${img(p)}${two ? img(p + 1) : ''}</div><div class="nav"><button class="btn" type="button" data-d="-1" ${p <= 1 ? 'disabled' : ''}>이전</button><span>${two ? `${p}, ${p + 1}` : p} / ${N}쪽</span><button class="btn" type="button" data-d="1" ${p >= N || two && p + 1 >= N ? 'disabled' : ''}>다음</button><button class="btn main x" type="button">덮기</button></div>`; };
  const go = d => { const q = wide ? d > 0 ? p === 1 ? 2 : p + 2 : p === 2 ? 1 : p - 2 : p + d; if (q < 1 || q > N) return; p = q; snd.play('page'); show(); };
  el.onclick = e => { const b = e.target.closest('[data-d]'); if (b) go(+b.dataset.d); else if (e.target.tagName === 'IMG') { const r = $('.pages', el).getBoundingClientRect(); go(e.clientX > r.x + r.width / 2 ? 1 : -1); } }; const key = e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') closeModal(); }; addEventListener('keydown', key); $('#modal').done = () => { removeEventListener('keydown', key); snd.play('bookClose'); };
  let sx = 0; el.ontouchstart = e => { sx = e.touches[0].clientX; }; el.ontouchend = e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); }; snd.play('bookOpen'); show();
}
