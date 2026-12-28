// 소리: 배경 음악 두 곡(짜기, 경주)과 실제 녹음 효과음. 화면과 규칙을 모릅니다.
import { SFX } from './sfx-map.js';
const base = new URL('../../assets/audio/', import.meta.url).href, tr = {}, turn = {}; let ac = null, out = null, buf = null, vol = .7, mvol = .45, scene = null;
for (const k of ['weave', 'race']) { const a = new Audio(); a.preload = 'none'; a.loop = true; a.volume = 0; a.src = base + k + '.mp3'; tr[k] = a; }
const fade = (a, to) => { clearInterval(a.f); a.f = setInterval(() => { const d = to - a.volume; if (Math.abs(d) < .02) { a.volume = to; clearInterval(a.f); if (!to) a.pause(); } else a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(d) * .015)); }, 50); };
export const snd = {
  unlock() { if (ac) { if (ac.state !== 'running') ac.resume?.().catch(() => {}); return this.tune(); } try { ac = new (window.AudioContext || window.webkitAudioContext)(); const l = ac.createDynamicsCompressor(); l.threshold.value = -10; l.ratio.value = 6; l.connect(ac.destination); out = ac.createGain(); out.gain.value = vol; out.connect(l); fetch(base + 'sfx.wav').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { buf = b; }).catch(() => {}); } catch { ac = null; } this.tune(); },
  volume(v) { vol = v; if (out) out.gain.value = v; }, music(v) { mvol = v; this.tune(); }, scene(s) { scene = s; this.tune(); },
  tune() { for (const k in tr) { const a = tr[k], on = k === scene && mvol > 0 && ac && !document.hidden; if (on) { if (a.paused) a.play().then(() => fade(a, mvol * .8)).catch(() => {}); else fade(a, mvol * .8); } else if (!a.paused) fade(a, 0); } },
  play(k, v = 1) { const L = SFX[k]; if (!L || !v || !ac || ac.state !== 'running' || !buf || !vol) return; const i = turn[k] = ((turn[k] ?? Math.floor(Math.random() * L.length)) + 1) % L.length, [t, d] = L[i], s = ac.createBufferSource(), g = ac.createGain(), tune = /^(turn|bell|point|merge|goal|win)$/.test(k); s.buffer = buf; s.playbackRate.value = tune ? 1 : .94 + Math.random() * .12; g.gain.value = v * (tune ? 1 : .88 + Math.random() * .2) * 1.4; s.connect(g).connect(out); s.start(ac.currentTime, t, d); },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const k in tr) tr[k].pause(); else snd.tune(); });
