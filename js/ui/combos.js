// 마법 조합 18가지를 한눈에. 지금 내 양탄자에서 가장 가까운 자리를 함께 보여 줌
import { modal } from './dom.js';
import { CLOTH } from '../game/data.js';
import { spells, fabrics, family, best, allPatterns, cloth, masks, seq } from '../game/rules.js';
export const mini = (b, k, r) => { const o = r ? b : Array(12).fill(null), c = r ? r.cells : k === 9 ? seq(12) : masks[k][0]; return `<span class="mini" style="--k:${CLOTH[cloth(k)]}">${seq(12).map(i => `<i class="${c.includes(i) ? o[i] === cloth(k) ? 'have' : 'need' : o[i] != null ? 'other' : ''}"></i>`).join('')}</span>`; };
export function showCombos(b) {
  const own = allPatterns(b); modal(`<button class="x" type="button">닫기</button><h2>모든 조합</h2><p class="key"><span><i class="have"></i>놓은 천</span><span><i class="need"></i>더 놓을 칸</span><span><i class="other"></i>다른 천이 있는 칸</span></p><div class="combos">${fabrics.map((f, t) => `<section style="--k:${CLOTH[t]}"><h3><i class="cl" style="background-position:${t % 4 * 340 / (1536 - 340) * 100}% ${(t >> 2) * 340 / (1024 - 340) * 100}%"></i>${f}</h3><ul>${family(t).map(k => { const r = best(b, k), got = own.includes(k); return `<li class="${got ? 'got' : r ? '' : 'no'}">${mini(b, k, r)}<p><b>${spells[k][0]}</b><em>${got ? '완성' : r ? `${r.n} / ${r.of}장` : '만들 자리가 없음'}</em><small class="sh">${spells[k][2]}</small><small>${spells[k][3]}</small></p></li>`; }).join('')}</ul></section>`).join('')}</div><p class="fine">칸이 겹치는 같은 천의 마법은 단계가 더 높은 것만 적용합니다.</p>`, 'wide');
}
