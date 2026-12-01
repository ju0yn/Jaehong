# 🦁 ERICA LIFE

한양대학교 ERICA 캠퍼스를 소개하고, 학생 생활에 도움이 되는 기능을 모은 웹사이트입니다.

🔗 **사이트 바로가기:** https://shkang141414-code.github.io/nojaehong/

## 주요 기능

| 카테고리 | 설명 |
|---|---|
| 📚 **공부** | 과목별 공부 타이머. 오늘 목표·달성률, 최근 7일 그래프, 🔥 연속 공부 일수, 🍅 뽀모도로 알림, CSV 내보내기. 새로고침해도 타이머가 이어져요. (단축키: Enter 시작, Space 시작/일시정지) |
| 🍚 **맛집** | 정문 앞·한대앞역·중앙동(중앙역) 맛집 28곳을 지도에 표시. 누르면 메뉴·가격·주소·영업시간·전화·도보 시간이 나와요. 검색, 정렬, 종류·가격 필터, ⭐ 즐겨찾기, 🎲 "오늘 뭐 먹지?" |
| 🎮 **미니게임** | **에리카에서 살아남기** — 운명 뽑기(성별·집안·입학 나이)로 시작해 입학, 군대, 대학원, 취업, 결혼·출산, 은퇴를 거쳐 생을 마칠 때까지 1년에 3번씩 선택하는 인생 시뮬레이션. ERICA 전체 학과 42개 선택, 내 이름 설정, 이벤트 185개, 자동 저장·이어하기, 명예의 전당, 결과 공유. 마지막엔 "당신의 인생은 N분의 1"! |
| 🏫 **캠퍼스 소개** | ERICA의 뜻, 숫자로 보는 ERICA, 학연산 클러스터, 연혁, 단과대학, 오시는 길 |

## 폴더 구조

```
nojaehong/
├── index.html        # 메인 페이지
├── study.html        # 공부 타이머
├── food.html         # 맛집 지도
├── game.html         # 미니게임
├── about.html        # 캠퍼스 소개
├── 404.html          # 없는 주소로 들어왔을 때 보여주는 페이지
├── favicon.svg       # 브라우저 탭 아이콘
├── css/
│   ├── style.css     # 모든 스타일을 불러오는 파일 (+ Pretendard 웹폰트)
│   ├── base.css      # 색상 변수, 기본 스타일, 접근성
│   ├── nav.css       # 상단 메뉴
│   ├── hero.css      # 메인 화면
│   ├── layout.css    # 공통 레이아웃, 카드, 맨 위로 버튼
│   ├── study.css / food.css / game.css / about.css   # 페이지별 스타일
│   └── responsive.css  # 모바일 대응
├── js/
│   ├── common.js     # 모든 페이지 공통 (맨 위로 버튼, 연도 표시)
│   ├── study.js      # 공부 타이머 기능
│   ├── food-data.js  # 맛집 데이터 (메뉴·가격·좌표·영업시간)
│   ├── food.js       # 맛집 지도 기능
│   ├── game-data.js  # 미니게임 학과·집안·이벤트 데이터
│   ├── game.js       # 미니게임 진행 로직 (저장·명예의 전당 포함)
│   └── about.js      # 캠퍼스 소개 애니메이션
├── vendor/leaflet/   # 지도 라이브러리 (Leaflet 1.9.4)
└── images/
    └── campus.jpg    # 메인 배경 사진: ERICA 정문 (Roci xu, CC BY-SA 4.0, Wikimedia Commons)
```

> 공부 기록, 맛집 즐겨찾기, 게임 저장·명예의 전당은 모두 **각자의 브라우저(localStorage)**에 저장돼요. 서버로 전송되지 않아요.

## 직접 수정하기

- **캠퍼스 사진 바꾸기:** `images/campus.jpg` 파일을 다른 사진으로 바꾸면 메인 화면 배경이 바뀌어요. (다른 사진을 쓸 때는 저작권과 출처 표시를 확인하세요)
- **맛집 추가하기:** `js/food-data.js`의 `restaurants` 목록에 이름, 종류, 가격, 좌표(lat/lng)를 추가하세요.
- **미니게임 이벤트 추가하기:** `js/game-data.js`의 `EVENTS` 목록에 새 이벤트를 추가하세요.

## 사용 기술

- HTML / CSS / JavaScript (별도 설치 없이 동작)
- [Leaflet](https://leafletjs.com/) + [OpenStreetMap](https://www.openstreetmap.org/) (OSM France HOT 타일) — 맛집 지도
- [Pretendard](https://github.com/orioncactus/pretendard) — 웹폰트
- GitHub Pages — 배포

## 실행 방법

`index.html`을 브라우저로 열면 바로 실행됩니다.
