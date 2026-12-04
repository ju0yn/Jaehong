# 🦁 ERICA LIFE

한양대학교 ERICA 캠퍼스를 소개하고, 학생 생활에 도움이 되는 기능을 모은 웹사이트입니다.

🔗 **사이트 바로가기:** https://ju0yn.github.io/Not-Jaehong-But-Jaehong/

## 필요성

ERICA 학생이 학교생활에서 자주 찾는 시간표, 학점, 공부 기록, 맛집, 커뮤니티는 보통 서로 다른 앱과 사이트에 흩어져 있습니다. ERICA LIFE는 이 기능들을 한곳에 모아, 설치나 가입 부담을 줄이고 휴대폰과 PC에서 바로 쓸 수 있게 하려고 만들었습니다. 커뮤니티 글쓰기처럼 본인 확인이 필요한 기능만 구글 로그인을 사용합니다.

## 전체 구성

HTML, CSS, JavaScript로 만든 정적 웹사이트이며 GitHub Pages로 배포합니다.

| 구분 | 페이지 |
|---|---|
| 안내 | 메인(index.html), 캠퍼스 소개(about.html) |
| 학업 | 공부(study.html), 시간표(timetable.html), 학점 계산기(grade.html) |
| 생활 | 맛집(food.html), 커뮤니티(community.html), 미니게임(game.html) |
| 도우미 | ERICAi(ai.html) |

개인 기록은 주로 각자의 브라우저에 저장하고, 커뮤니티와 같이 공부하기처럼 여러 사람이 함께 쓰는 기능은 Firebase를 사용합니다.

## 주요 기능

| 카테고리 | 설명 |
|---|---|
| 공부 | 과목별 공부 타이머와 기록 통계, 알람, 백색소음, 실시간 공부방 |
| 시간표 | 수업을 넣으면 주간 시간표 완성. 겹침 경고, 이미지 저장, 백업 |
| 학점 계산기 | 전체·전공 평점과 이수 학점 계산, 목표 평점에 필요한 평균 안내 |
| 맛집 | 학교 주변 맛집 35곳 지도. 검색, 필터, 즐겨찾기, 지금 갈 만한 곳 추천 |
| 커뮤니티 | 에리카 광장 익명 게시판. 댓글, 검색, HOT 게시판 (글쓰기는 구글 로그인) |
| 미니게임 | 에리카에서 살아남기. 선택으로 입학부터 노년까지 살아 보는 인생 시뮬레이션 |
| 캠퍼스 소개 | ERICA의 뜻, 연혁, 단과대학, 오시는 길 |

## 폴더 구조

```
Not-Jaehong-But-Jaehong/
├── index.html        # 메인 페이지
├── study.html        # 공부 타이머
├── timetable.html    # 시간표
├── grade.html        # 학점 계산기
├── community.html    # 커뮤니티 (에리카 광장)
├── food.html         # 맛집 지도
├── game.html         # 미니게임
├── about.html        # 캠퍼스 소개
├── ai.html           # ERICAi
├── 404.html          # 없는 주소로 들어왔을 때 보여주는 페이지
├── favicon.svg       # 브라우저 탭 아이콘
├── css/
│   ├── style.css     # 모든 스타일을 불러오는 파일 (+ Pretendard 웹폰트)
│   ├── base.css      # 색상 변수, 기본 스타일, 접근성
│   ├── nav.css       # 상단 메뉴
│   ├── hero.css      # 메인 화면
│   ├── layout.css    # 공통 레이아웃, 카드, 맨 위로 버튼
│   ├── study.css / food.css / game.css / about.css   # 페이지별 스타일
│   ├── timetable.css / grade.css / community.css     # 시간표·학점 계산기·커뮤니티 스타일
│   └── responsive.css  # 모바일 대응
├── js/
│   ├── common.js     # 모든 페이지 공통 (맨 위로 버튼, 연도 표시)
│   ├── study.js      # 공부 타이머 기능
│   ├── study-alarm.js  # 공부 탭 ⏰ 알람
│   ├── study-noise.js  # 공부 탭 🎧 백색소음 (소리 파일 없이 브라우저가 직접 만들어요)
│   ├── study-room.js   # 공부 탭 👥 같이 공부하기 (Firebase 실시간 공부방)
│   ├── timetable.js  # 시간표 (그리기·겹침 처리·이미지 저장·백업)
│   ├── grade.js      # 학점 계산기 (평점·그래프·목표 평점·백업)
│   ├── community-data.js   # 커뮤니티 게시판 목록·예시 글
│   ├── community-local.js  # 커뮤니티 저장소: 이 브라우저에만 저장 (Firebase 설정이 없을 때)
│   ├── community-cloud.js  # 커뮤니티 저장소: Firebase (모두에게 공개)
│   ├── firebase-config.js  # Firebase 설정값 (비어 있으면 브라우저 저장 모드)
│   ├── community.js  # 커뮤니티 화면 (목록·글 보기·글쓰기·댓글·검색·신고)
│   ├── food-data.js  # 맛집 데이터 (메뉴·가격·좌표·영업시간)
│   ├── food.js       # 맛집 지도 기능
│   ├── game-data.js  # 미니게임 학과·집안·이벤트 데이터
│   ├── game-story.js # 미니게임 이야기 이벤트 (학년별 장면, 단짝 동기 이야기, 퀴즈·딜레마·카톡·운명)
│   ├── game.js       # 미니게임 진행 로직 (저장·명예의 전당·⚡ 자동 모드 포함)
│   └── about.js      # 캠퍼스 소개 애니메이션
├── vendor/leaflet/   # 지도 라이브러리 (Leaflet 1.9.4)
└── images/
    ├── main.jpg      # 메인·캠퍼스 소개 첫 화면 사진: 캠퍼스 전경
    ├── campus.jpg    # 메인 '캠퍼스 소개' 카드 사진: ERICA 정문 (Roci xu, CC BY-SA 4.0, Wikimedia Commons)
    ├── ericai-logo.svg        # ERICAi 로고 (밝은 바탕용)
    ├── ericai-logo-white.svg  # ERICAi 로고 (어두운 바탕용)
    └── ericai-icon.svg        # ERICAi 아이콘 (떠 있는 버튼·파비콘)
```

> 같이 공부하기 방에 들어가 있을 때만 닉네임·과목·오늘 공부 시간·한마디가 같은 방 사람들에게 공유돼요.
> 공부 기록, 시간표, 성적, 맛집 즐겨찾기, 게임 저장·명예의 전당은 모두 **각자의 브라우저(localStorage)**에 저장돼요. 서버로 전송되지 않아요.

## 📱 앱으로 쓰기

ERICA LIFE는 휴대폰 홈 화면에 설치해서 앱처럼 쓸 수 있어요 (PWA).

- **안드로이드·PC 크롬/엣지:** 맨 위 **앱으로 설치**를 누르거나, 주소창의 설치 아이콘을 눌러요.
- **아이폰·아이패드:** 사파리에서 열고 **공유 → 홈 화면에 추가**. 맨 위 **앱으로 설치**를 누르면 방법이 나와요.
- 한 번 열어 본 페이지는 인터넷이 끊겨도 열려요. 시간표·학점·공부 기록은 원래 기기에 저장돼서 오프라인에서도 그대로 써요.
- 사이트를 GitHub에 올리면 설치한 앱도 다음에 열 때 자동으로 최신이 돼요. 크게 바꿨는데 예전 화면이 남으면 `sw.js`의 `VERSION`을 올려 주세요.

## ERICAi

ERICAi는 ERICA LIFE의 AI예요. 이름은 ERICA와 AI를 합친 말장난이에요. 상단 메뉴의 ERICAi 로고(큰 화면)나 오른쪽 아래 금색 i 버튼에서 쓸 수 있고, 학교생활뿐 아니라 무엇이든 도와요.

- **실시간 답변**: 글자가 써 내려가듯 바로 보이고, ⏹ 멈추기 · 🔄 다시 답변 · 📋 복사 · 🔊 듣기(읽어 주기)
- **보기 좋은 답변**: 제목·목록·표·코드 블록(복사 버튼)·수식(LaTeX, KaTeX로 표시)
- **첨부**: 📎 사진(문제·필기·시간표 캡처)·PDF·텍스트/코드 파일. 붙여넣기·끌어다 놓기도 돼요. 이어지는 질문에서도 30분 동안 직전 첨부를 기억해요
- **도구**: 코드를 직접 실행해서 계산 확인, 질문 속 링크 내용 읽기
- **📒 내 기록 참고**: 이 브라우저의 시간표·학점·공부 기록·알람·맛집 즐겨찾기를 보고 "내일 내 수업 뭐야?", "목표 평점까지 몇 점 필요해?" 같은 질문에 답해요 (서버에 저장하지 않아요)
- **사이트 기능 실행**: "시간표에 넣어 줘", "50분 알람 맞춰 줘", "목표 3시간으로", "학점 계산기에 추가해 줘" → 확인 버튼을 누르면 실제로 반영돼요
- **🧠 꼼꼼하게**: 더 큰 모델로 천천히 답해요 · **🎤 말로 묻기**(음성 인식)
- 학식(HY-SQUARE 주간메뉴), 셔틀·학사일정 지식 파일(`data/erica-kb.md`), 맛집 목록을 참고해 ERICA 질문에 정확히 답하고, 필요하면 관리자 상담으로 연결해요

Firebase AI Logic(Gemini) 설정 방법은 [`AI_ASSISTANT_SETUP.md`](AI_ASSISTANT_SETUP.md)를 참고하세요.

## 직접 수정하기

- **캠퍼스 사진 바꾸기:** `images/main.jpg`를 바꾸면 메인 화면 배경과 캠퍼스 소개 첫 화면이 함께 바뀌어요. (다른 사진을 쓸 때는 저작권과 출처 표시를 확인하세요)
- **맛집 추가하기:** `js/food-data.js`의 `restaurants` 목록에 이름, 종류, 가격, 좌표(lat/lng)를 추가하세요.
- **미니게임 이벤트 추가하기:** `js/game-data.js`의 `EVENTS` 목록에 새 이벤트를 추가하세요.

## 커뮤니티를 모두에게 공개하기 (Firebase)

`js/firebase-config.js`가 비어 있으면 커뮤니티 글은 각자 브라우저에만 저장돼요. 아래처럼 설정하면 모든 방문자가 같은 글을 봐요.

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트를 만들고 **웹 앱**을 등록해요.
2. 나오는 `firebaseConfig` 값을 `js/firebase-config.js`의 `window.FIREBASE_CONFIG`에 넣어요.
3. **Firestore Database**를 만들어요 (위치: asia-northeast3 서울, 프로덕션 모드).
4. Firestore → **규칙** 탭에 저장소의 `firestore.rules` 내용을 통째로 붙여 넣고 게시해요.
5. **Authentication** → 로그인 방법에서 **Google**을 켜고, 설정 → 승인된 도메인에 `ju0yn.github.io`를 추가해요.
6. (관리자 지정) 사이트에서 한 번 로그인한 뒤, Authentication → 사용자 목록에서 내 **사용자 UID**를 복사해요. Firestore에서 `admins` 컬렉션을 만들고, 문서 ID를 그 UID로 해서 빈 문서를 추가하면 신고 목록과 관리자 삭제 기능이 보여요.

> 공부 탭의 **같이 공부하기**도 같은 Firebase 프로젝트와 구글 로그인을 써요. `firestore.rules`가 바뀌면(공부방 규칙 추가 등) 4번처럼 규칙 탭에 다시 붙여 넣고 게시해야 적용돼요.

익명 보호: 글·댓글에는 계정 ID를 저장하지 않고, `계정ID|글ID`를 SHA-256으로 바꾼 값만 저장해요. 같은 글 안에서만 같은 사람임을 알 수 있어서(익명1, 익명2…) 다른 글과는 연결되지 않아요. 보안 규칙이 같은 방식으로 계산해 위조를 막아요.

## 사용 기술

- HTML / CSS / JavaScript (별도 설치 없이 동작)
- [Leaflet](https://leafletjs.com/) + [OpenStreetMap](https://www.openstreetmap.org/) (OSM France HOT 타일) — 맛집 지도
- [Pretendard](https://github.com/orioncactus/pretendard) — 웹폰트
- [Firebase](https://firebase.google.com/) (Firestore, Authentication) — 커뮤니티 공개 모드, 같이 공부하기
- Web Audio API — 알람 소리와 백색소음
- GitHub Pages — 배포

## 실행 방법

`index.html`을 브라우저로 열면 바로 실행됩니다.
