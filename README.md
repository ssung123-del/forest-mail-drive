# 숲길 편지 배달

작은 우편 버스로 아침 숲길을 달려 우체통 세 곳에 편지를 전하는 3D 게임입니다. 한 판은 1~2분 걸리고, 설치 없이 휴대폰과 컴퓨터의 웹브라우저에서 됩니다.

**해 보기:** https://ssung123-del.github.io/forest-mail-drive/

- 화면 왼쪽과 오른쪽을 누르거나 ←→ 키로 운전합니다. 부스터는 화면 버튼이나 ↑·스페이스, 브레이크는 화면 버튼이나 ↓ 키입니다.
- 부딪혀도 끝나지 않고 시간만 늦어집니다. 마지막에 배달·안전·신속 도장을 받습니다.
- 최고 기록은 하는 사람의 브라우저에만 저장되고 어디로도 보내지 않습니다.
- 숲의 햇빛과 그림자는 Blender로 미리 계산해 `tex/light.webp` 한 장에 담았습니다.
- `world.js` 숲과 빛 · `course.js` 장애물 배치 · `crash.js` 충돌 · `fx.js` 물과 흙먼지 · `game.js` 운전과 편지 · `sound.js` 소리

## 쓰인 재료
- 흙, 나무껍질, 바위, 통나무, 그루터기, 나무통, 상자, 등불, 이끼, 풀, 꽃, 숲 배경: [Poly Haven](https://polyhaven.com) (CC0)
- 모형 제작과 빛 계산: [Blender](https://www.blender.org)
- 3D 그리기: [Three.js](https://threejs.org) (MIT)
- 글꼴: Gowun Batang, Gowun Dodum, Nanum Pen Script (Google Fonts)
- 버스, 나무, 고사리, 버섯 모형과 게임 코드: Claude Code로 제작
