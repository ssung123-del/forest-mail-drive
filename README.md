# Dear Forest · 숲길 편지 배달

각진 빨간 우편차로 숲길을 달려 우체통 세 곳에 편지를 전하고 마을에 도착하는 3D 게임입니다. 한 판은 1~2분 걸리고, 설치 없이 휴대폰과 컴퓨터의 웹브라우저에서 됩니다.

**해 보기:** https://ssung123-del.github.io/forest-mail-drive/

- 화면 왼쪽과 오른쪽을 누르거나 ←→ 키로 운전합니다. 부스터는 화면 버튼이나 ↑·스페이스, 브레이크는 화면 버튼이나 ↓ 키입니다.
- 달리는 중에도 오른쪽 위 버튼이나 C 키로 1인칭(운전석)과 3인칭을 바꿉니다. L 키를 누르면 빛과 그림자, 운전석 시야를 조절하는 판이 열립니다.
- 부딪혀도 끝나지 않고 시간만 늦어집니다. 마지막에 배달·짐지킴·신속 도장을 받습니다.
- 바위와 나무통 자리는 날마다 바뀌고, 같은 날에는 모두 같은 길을 달립니다. 그날 가장 빨랐던 내 우편차가 반투명하게 함께 달립니다.
- 길을 건너는 여우를 기다려 주면 선물을 받고, 편지 30통을 편지함에 모을 수 있습니다. 숲은 하는 사람의 시각을 따라 아침(5~12시), 노을(12~18시), 밤(18~5시)으로 바뀝니다.
- 최고 기록과 모은 편지는 하는 사람의 브라우저에만 저장되고 어디로도 보내지 않습니다.
- 숲의 햇빛과 그림자는 Blender로 미리 계산해 `tex/light.webp`와 `tex/dusk.webp`에 담았습니다.
- `world.js` 숲과 빛 · `course.js` 장애물 배치 · `crash.js` 충돌 · `fx.js` 물과 흙먼지 · `animal.js` 여우 · `mood.js` 시간대 · `keep.js` 기록과 편지 · `game.js` 운전과 편지 · `truck.js` 우편차 · `village.js` 마을 · `look.js` 톤매핑과 그림자와 AO · `seat.js` 운전석 시점 · `glass.js` 앞 유리와 와이퍼 · `sound.js` 소리와 음악

## 쓰인 재료
- 흙, 나무껍질, 바위, 그루터기, 나무통, 상자, 등불, 이끼, 풀, 꽃, 숲 배경, 마을의 벽·기와·돌·널빤지·돌바닥, 운전석 가죽: [Poly Haven](https://polyhaven.com) (CC0)
- 여우: [Khronos glTF Sample Assets의 Fox](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox). 모형 PixelMannen (CC0), 뼈대와 움직임 tomkranis (CC BY 4.0), glTF 변환 @AsoboStudio·@scurest (CC BY 4.0). 표면을 매끄럽게 다듬고 움직임을 프레임으로 바꿔 썼습니다.
- 모형 제작과 빛 계산: [Blender](https://www.blender.org)
- 3D 그리기: [Three.js](https://threejs.org) (MIT)
- 글꼴: Gowun Batang, Gowun Dodum, Nanum Pen Script (Google Fonts)
- 우편차와 운전석, 마을과 사람들, 나무, 고사리, 버섯 모형, 음악, 게임 코드: Claude Code로 제작
