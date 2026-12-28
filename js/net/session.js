// 한 판의 진행 상태를 쥐고 있는 곳. 화면은 이 모양만 알면 되므로, 온라인 방은 같은 모양의 RemoteSession을 만들어 끼우면 됩니다.
//   g            : 규칙 엔진 상태(JSON)
//   act(name, …) : 규칙 엔진의 행동을 실행. 온라인에서는 서버에 보내고 새 상태를 받아 돌려주면 됩니다.
//   mine         : 이 기기에서 조작하는 자리 번호 목록
import * as R from '../game/rules.js';
const ACTIONS = ['chooseStart', 'submit', 'award', 'place', 'startTurn', 'throwDice', 'accept', 'finalMove', 'useItem', 'arrive'];
export class LocalSession {
  constructor({ seats, g = null, log = [] }) { this.kind = 'local'; this.seats = seats; this.log = log; this.mine = [0]; if (g) this.g = g; else { this.g = R.newGame(seats.map((s, i) => ({ name: s.name, bot: i > 0 }))); R.nextSetup(this.g); } }
  async act(name, ...a) { if (!ACTIONS.includes(name)) throw Error('모르는 행동: ' + name); return R[name](this.g, ...a); }
  pack() { return { at: Date.now(), g: this.g, seats: this.seats, log: this.log }; }
}
