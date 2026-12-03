# 🦁 ERICA LIFE

한양대학교 ERICA 캠퍼스를 소개하고, 학생 생활에 도움이 되는 기능을 모은 웹사이트입니다.

🔗 **사이트 바로가기:** https://shkang141414-code.github.io/nojaehong/

## 주요 기능

| 카테고리 | 설명 |
|---|---|
| 📚 **공부** | 과목을 입력하고 타이머로 공부 시간을 측정해요. 기록은 브라우저에 저장되고, 오늘 공부한 시간과 과목별 누적 시간을 그래프로 보여줘요. |
| 🍚 **맛집** | 캠퍼스 주변 맛집을 지도에 표시하고 대표 메뉴와 가격대를 알려줘요. 종류별, 1만원 이하 필터를 지원해요. |
| 🎮 **미니게임** | **에리카에서 살아남기** — 운명 뽑기(성별·집안·입학 나이)로 시작해 입학, 군대, 대학원, 취업, 결혼·출산, 은퇴를 거쳐 생을 마칠 때까지 1년에 3번씩 선택하는 인생 시뮬레이션. 마지막엔 "당신의 인생은 N분의 1"! |
| 🏫 **캠퍼스 소개** | ERICA의 뜻과 찾아오는 길을 소개해요. |

## 폴더 구조

```
nojaehong/
├── index.html        # 메인 페이지
├── study.html        # 공부 타이머
├── food.html         # 맛집 지도
├── game.html         # 미니게임
├── about.html        # 캠퍼스 소개
├── css/
│   ├── style.css     # 모든 스타일을 불러오는 파일
│   ├── base.css      # 색상 변수, 기본 스타일
│   ├── nav.css       # 상단 메뉴
│   ├── hero.css      # 메인 화면
│   ├── layout.css    # 공통 레이아웃, 카드
│   ├── study.css / food.css / game.css   # 페이지별 스타일
│   └── responsive.css  # 모바일 대응
├── js/
│   ├── study.js      # 공부 타이머 기능
│   ├── food-data.js  # 맛집 데이터
│   ├── food.js       # 맛집 지도 기능
│   ├── game-data.js  # 미니게임 학과·이벤트 데이터
│   └── game.js       # 미니게임 진행 로직
└── images/
    └── campus.jpg    # 메인 배경 사진 (직접 추가)
```

## 직접 수정하기

- **캠퍼스 사진 바꾸기:** `images/campus.jpg` 파일을 넣으면 메인 화면 배경이 됩니다.
- **맛집 추가하기:** `js/food-data.js`의 `restaurants` 목록에 이름, 종류, 가격, 좌표(lat/lng)를 추가하세요.
- **미니게임 이벤트 추가하기:** `js/game-data.js`의 `EVENTS` 목록에 새 이벤트를 추가하세요.

## 사용 기술

- HTML / CSS / JavaScript (별도 설치 없이 동작)
- [Leaflet](https://leafletjs.com/) + [OpenStreetMap](https://www.openstreetmap.org/) — 맛집 지도
- GitHub Pages — 배포

## 실행 방법

`index.html`을 브라우저로 열면 바로 실행됩니다.
