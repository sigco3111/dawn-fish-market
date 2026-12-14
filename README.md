# 새벽 생선시장

해가 뜨기 전 60초. 사람 상인이 고개를 돌린 틈에 생선을 끌어오고, 같은 생선을 노리는 옆 골목 고양이의 앞발을 쳐내는 3D 스텔스 아케이드입니다.

## 조작

- **포획:** 생선이나 이름표를 누른 채 기다립니다. 막대가 연두색이 되면 손을 떼세요. 붉은 시선이 닥치기 직전이라면 일찍 떼어 숨을 수 있습니다. 키보드는 1–6입니다.
- **견제:** 보라색 앞발 표시 또는 하단 버튼을 탭합니다(Space). 스페이스를 꾹 눌러도 한 번만 나갑니다. 견제나 헛스윙 직후에는 포획 게이지가 0.45초 멈추지만 이미 채운 양은 유지됩니다. 같은 생선을 두 고양이가 잡으면 생선을 누른 채 앞발을 세 번 따로 눌러 쟁탈전을 끝내세요. 승리 직후엔 0.24초만 쉬어갑니다. 혼자 조작하는 경우 앞발부터 쳐내고 다시 노릴 수도 있습니다.
- **미끼:** 한 판에 두 번. 상인과 라이벌의 주의를 잠시 돌립니다(E).
- **3막:** 새벽 좌판 → 빨라진 시선 → 상인의 시선에 경비견의 소음 감지 추가. 세 번 들키면 판이 끝납니다.
- **기록:** 8종 생선 도감과 개인 최고 점수는 브라우저에 저장됩니다. 경기 결과는 신문 PNG로 저장하거나 공유할 수 있습니다. 소리는 기본으로 꺼져 있습니다.

## v0.1.2

- 상대 고양이를 오른쪽 앞 통로로 옮겨 얼굴이 좌판이나 상자에 가려지지 않도록 했습니다.
- 앞발을 타이밍에 맞춰 쓰도록, 쳐내거나 빗나갔을 때 포획 게이지에 짧은 정지를 넣었습니다.

## v0.1.1

- 3막에도 상인 시선이 이어집니다. 시야 폭을 좁히고 발각까지 시간을 조금 늘려 소음과 동시에 대응할 틈을 줍니다.
- 발각 시 해당 좌판에 경고, 상인의 손짓과 고양이의 움찔 동작을 더했습니다. 쟁탈전에는 타격 효과와 3칸 진행 표시가 나옵니다.

## 로컬에서 실행

압축을 푼 폴더에서 `python3 -m http.server 8000`을 실행하고 `http://localhost:8000`을 여세요. 브라우저는 WebGL 2를 지원해야 합니다. 정적 사이트이므로 서버에서 실행할 코드나 계정 로그인이 필요하지 않습니다. `19-main.mjs`, `20-view.mjs`, `21-rules.mjs`는 수정용 소스이며, 빌드 전 `19-main.mjs`, `20-view.mjs`, `21-rules.mjs`, `23-qa.mjs`, `22-package.json`은 앞 숫자를 떼고 별도 작업 폴더에 복사하세요. 그곳에서 `npm install`, `npm test`, `npm run build`를 실행한 뒤 결과물 `2-10-fm-v012.js`를 사이트 폴더에 복사합니다. `index.html`은 이 파일을 불러오며, `17-bundle.js`는 이전 v0.1.0 번들입니다.

## 제작 정보

[철판 위의 무법자: 셰프 몰래 한입](https://grill-food-thief.vercel.app/)에서 시선 피하기, 홀드, 라이벌 방해를 참고했습니다. 게임 코드와 연출은 별개로 제작했습니다.

| 사용 | 출처 / 권리 |
|---|---|
| 고양이·개 모델 | [Quaternius, Animal Pack Vol.2](https://opengameart.org/content/animated-animales-low-poly), CC0 1.0. 게임에서 재색칠 |
| 사람 상인·냉동고 | [Kenney, Mini Market](https://kenney.nl/assets/mini-market), CC0 1.0. 외부 GLB 텍스처를 내장 |
| 생선 8종 | [なちゃっと, Fish Model Gallery](https://cda-social.github.io/fish/gallery.html), CC0 1.0. 경량 메시 사용 |
| 야옹 | [IgnasD, Meow](https://opengameart.org/content/meow), CC0 1.0 |
| 발소리 | [GboxMikeFozzy, Footsteps](https://opengameart.org/content/footsteps-0), CC0 1.0. `02-footstep.ogg`를 고양이 발소리용으로 필터링 |
| 폰트 | [Galmuri11 Bold](https://github.com/quiple/galmuri), SIL OFL 1.1 |
| 3D | [Three.js](https://threejs.org/), MIT |

외부 에셋의 라이선스 사본은 `24-LICENSES.txt`에 있습니다.
