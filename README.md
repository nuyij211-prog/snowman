# 눈사람 만들기

눈덩이 두 개를 굴려 쌓고, 깎고 붙이고 그려서 눈사람을 만드는 휴대폰용 3D 웹게임입니다.

- `index.html` 화면과 버튼
- `game.js` 굴리기, 쌓기, 조각, 저장, 명예의 전당 화면
- `snow.js` 굴리는 눈덩이와 눈 표면
- `clay.js` 깎고 붙이고 칠하는 눈덩어리
- `world.js` 눈밭, 하늘, 나무
- `hall.js` 명예의 전당 저장소
- `config.js` Firebase 설정값 (비어 있으면 연습 모드)
- `firestore.rules` 명예의 전당 접근 규칙

내 컴퓨터에서 보기: 이 폴더에서 `python3 -m http.server` 실행 후 `http://localhost:8000`

## 명예의 전당 켜기

1. Firebase 콘솔에서 프로젝트를 만들고 웹 앱을 추가해 나온 설정값을 `config.js`의 `firebase`에 넣는다.
2. Authentication에서 익명 로그인과 Google 로그인을 켜고, 승인된 도메인에 게임 주소(`아이디.github.io`)를 넣는다.
3. Firestore Database를 프로덕션 모드로 만들고 `firestore.rules` 내용을 규칙에 붙여 넣어 게시한다.
4. 관리자: 게임 주소 뒤에 `#admin`을 붙여 명예의 전당을 열고 관리자 로그인을 누르면 관리자 번호가 나온다. Firestore에 `admins` 모음을 만들고 그 번호를 문서 ID로 하는 문서를 추가한다.
