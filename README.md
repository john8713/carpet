# 마법의 양탄자 — 3D 보드게임 시뮬레이터

천을 경매해 양탄자를 짜고 왕궁까지 경주하는 2~5인 보드게임을 3D 테이블에서 합니다. 컴퓨터와 겨룹니다. 게임 디자인: 최홍준

## 올리는 방법
빌드 과정이 없습니다. 이 폴더 **안의 내용 전체**를 저장소에 올리고 Settings → Pages → `main` / `(root)`를 고르면 됩니다.
Cloudflare Pages에도 그대로 올릴 수 있습니다. `index.html`을 더블클릭해서 여는 방식은 브라우저 보안 때문에 동작하지 않습니다.

## 구조
| 폴더 | 역할 |
|---|---|
| `js/game/` | 규칙 엔진과 구성품 정보. 화면, 물리, 통신을 모릅니다 |
| `js/render/` | Three.js 장면: 구성품 모양과 재질(`kit`), 자리 배치(`layout`), 연출(`table`), 카메라, 조명 |
| `js/physics/` | Rapier 물리 세계: 주사위와 금화 |
| `js/ui/` | 안내 띠, 메뉴, 조합표, 규칙서, 기록, 소리 |
| `js/net/` | 한 판의 상태를 쥔 세션. 온라인 방은 같은 모양의 `RemoteSession`을 만들어 끼우면 됩니다 |
| `js/app/` | 위 모듈을 잇는 진행자와 마우스, 터치 입력 |
| `assets/models/components.glb` | 말, 천 주머니, 접시 모델 (노드 이름 `pawn_body`, `pawn_trim`, `bag`, `bag_cord`, `dish`) |

## 바꾸기
- 규칙과 카드 효과: `js/game/rules.js`
- 카드 그림: `assets/cards.webp`(8열, 한 칸 512×715)와 절반 크기 `assets/cards-half.webp`
- 규칙서: `assets/book/01.webp` ~ `16.webp`
- 자리 배치: `js/render/layout.js` (단위 cm)

## 쓴 것
Three.js (MIT), Rapier (Apache-2.0), Pretendard·Gowun Batang·IM Fell DW Pica (OFL). 효과음은 Kenney (CC0).
