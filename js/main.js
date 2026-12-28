// 시작점: 그림과 모델을 불러와 모듈을 조립합니다.
import * as THREE from '../vendor/three.js';
import { makeStage, pickQuality } from './render/stage.js';
import { Table } from './render/table.js';
import { Rig } from './render/camera.js';
import { advance, speed } from './render/anim.js';
import { loadPhysics, Physics } from './physics/world.js';
import { Game } from './app/game.js';
import { menu } from './ui/menu.js';
import { snd } from './ui/audio.js';
import { $, store } from './ui/dom.js';
import { COLORS } from './game/data.js';
const settings = { vol: .7, mus: .45, speed: 1, cam: 1, q: null, ...store.get('settings', {}) };
(async () => {
  try {
    const q = pickQuality(settings.q), stage = makeStage($('#gl'), q), TL = new THREE.TextureLoader(), A = 'assets/'; const files = { cards: q.atlas, tiles: 'tiles.webp', board: q.board, lid: 'tex/lid.webp', cover: 'book/01.webp', wood: 'tex/wood.webp', woodN: 'tex/wood-n.webp', woodR: 'tex/wood-r.webp', felt: 'tex/felt.webp', feltN: 'tex/felt-n.webp', linen: 'tex/linen-n.webp' }; for (const c of COLORS) { files['mat_' + c.key] = `tex/mat-${c.key}.webp`; files['scr_' + c.key] = `tex/screen-${c.key}.webp`; }
    const K = Object.keys(files); let n = 0; const N = K.length + 3, tick = p => p.then(v => { $('#load-b').style.width = ++n / N * 100 + '%'; return v; }); const [list, glb] = await Promise.all([Promise.all(K.map(k => tick(TL.loadAsync(A + files[k])))), tick(new THREE.GLTFLoader().loadAsync(A + 'models/components.glb')), tick(loadPhysics()), tick(Promise.all(['92px Title', '700 62px Body', '500 20px Body', '104px Num'].map(f => document.fonts.load(f, '금화 나리 0123'))).catch(() => {}))]);
    const T = Object.fromEntries(K.map((k, i) => [k, list[i]])), phys = new Physics(), rig = new Rig(stage), table = new Table(stage, rig, phys, T, glb, snd), game = new Game({ stage, rig, phys, table, snd }); $('#peek').style.backgroundImage = `url(${A + q.atlas})`;
    const apply = () => { snd.volume(settings.vol); snd.music(settings.mus); speed.v = settings.speed; rig.auto = !!settings.cam; }; apply(); menu.init(game, settings, apply); stage.resize(); menu.title(); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => game.resize(), 120); }); for (const k of ['pointerdown', 'pointerup', 'keydown']) addEventListener(k, () => snd.unlock(), { capture: true });
    let last = performance.now(); const step = dt => { advance(dt); game.update(dt); }, loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); stage.render(); }; requestAnimationFrame(loop); setInterval(() => { if (document.hidden) { for (let i = 0; i < 10; i++) step(.05); last = performance.now(); } }, 500);
    $('#load').classList.add('off'); setTimeout(() => $('#load').remove(), 500); window.mc = { game, menu, stage, step, speed };
  } catch (e) { console.error(e); $('#load-t').textContent = '게임을 열지 못했습니다. WebGL을 지원하는 브라우저에서 새로고침해 주세요.'; }
})();
