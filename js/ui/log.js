// 진행 기록
import { $, esc } from './dom.js';
import { COLORS } from '../game/data.js';
export function render(S) { const el = $('#log'); el.innerHTML = `<h2>게임 기록<button type="button" class="cl">닫기</button></h2>` + S.log.map(l => l.h ? `<h3>${esc(l.h)}</h3>` : `<p style="--c:${COLORS[S.seats[l.i].color].c}"><b>${esc(S.seats[l.i].name)}</b> ${esc(l.t)}</p>`).join(''); $('.cl', el).onclick = () => toggle(false); el.scrollTop = 1e6; }
export function live(S) { if ($('#log').classList.contains('on')) render(S); }
export function toggle(v) { const el = $('#log'), on = v ?? !el.classList.contains('on'); el.classList.toggle('on', on); el.inert = !on; if (on) el.scrollTop = 1e6; return on; }
