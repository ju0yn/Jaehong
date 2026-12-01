// 에리카 80억 분의 1 — 입학부터 취업까지 이어지는 선택형 인생 시뮬레이터
// 운에 따라 갈린 결과의 확률을 모두 곱해서, 마지막에 "당신의 인생은 N분의 1"을 보여줍니다.

const DEPTS = [
  { name: "컴퓨터학부",           icon: "💻", bonus: { spec: 10 }, jobs: { big: "대형 IT기업 개발자", public: "공공기관 전산직", startup: "AI 스타트업 창업", grad: "AI 대학원 진학" } },
  { name: "인공지능학과",         icon: "🤖", bonus: { spec: 10 }, jobs: { big: "AI 리서치 엔지니어", public: "공공기관 데이터 분석가", startup: "AI 서비스 창업", grad: "AI 박사과정 진학" } },
  { name: "기계공학과",           icon: "⚙️", bonus: { spec: 5, gpa: 0.2 }, jobs: { big: "자동차 대기업 연구원", public: "에너지 공기업 기술직", startup: "로봇 하드웨어 창업", grad: "기계공학 대학원 진학" } },
  { name: "건축학부",             icon: "🏛️", bonus: { mental: -5, spec: 10 }, jobs: { big: "대형 건설사 설계팀", public: "토지주택 공기업", startup: "건축사사무소 개업", grad: "건축 대학원 유학" } },
  { name: "약학과",               icon: "💊", bonus: { gpa: 0.4, mental: -10 }, jobs: { big: "제약회사 연구원", public: "식약 관련 공공기관", startup: "동네 약국 개업", grad: "신약개발 대학원" } },
  { name: "경영학부",             icon: "📈", bonus: { network: 15 }, jobs: { big: "대기업 전략기획팀", public: "금융 공기업", startup: "커머스 스타트업 창업", grad: "MBA 진학" } },
  { name: "광고홍보학과",         icon: "📣", bonus: { network: 10, mental: 5 }, jobs: { big: "대형 광고대행사 AE", public: "공공기관 홍보팀", startup: "마케팅 에이전시 창업", grad: "미디어 대학원 진학" } },
  { name: "커뮤니케이션디자인학과", icon: "🎨", bonus: { spec: 10, mental: -5 }, jobs: { big: "IT기업 UX 디자이너", public: "공공 디자인 기관", startup: "디자인 스튜디오 창업", grad: "해외 디자인 대학원" } },
  { name: "문화인류학과",         icon: "🌏", bonus: { network: 5, mental: 10 }, jobs: { big: "글로벌 기업 리서처", public: "국제교류 공공기관", startup: "여행 콘텐츠 창업", grad: "인류학 대학원 진학" } },
  { name: "실용음악학과",         icon: "🎸", bonus: { mental: 15, gpa: -0.2 }, jobs: { big: "대형 엔터 소속 아티스트", public: "공공 문화재단", startup: "인디 레이블 설립", grad: "음악 대학원 유학" } },
];

const SEMESTERS = ["1학년 1학기", "1학년 2학기", "2학년 1학기", "2학년 2학기", "3학년 1학기", "3학년 2학기", "4학년 1학기", "4학년 2학기"];

// 이벤트: choices[].p 가 있으면 확률로 성공/실패가 갈림 (p 는 숫자 또는 상태를 받는 함수)
const EVENTS = [
  { title: "📖 중간고사 D-7", text: "벌써 중간고사가 일주일 남았다. 어떻게 할까?", choices: [
    { label: "도서관에서 밤샘 공부", ok: { gpa: 0.3, mental: -10 }, okMsg: "성적은 올랐지만 다크서클이 생겼다." },
    { label: "적당히 하고 잠은 잔다", ok: { gpa: 0.1, mental: 5 }, okMsg: "무난하게 시험을 봤다." },
    { label: "전날 벼락치기 (40%)", p: 0.4, ok: { gpa: 0.4, mental: 5 }, okMsg: "찍은 문제가 다 나왔다! 천재인가?", fail: { gpa: -0.4, mental: -10 }, failMsg: "백지를 내고 나왔다..." },
  ]},
  { title: "🎸 동아리 모집 기간", text: "학생회관 앞이 동아리 홍보로 북적인다.", choices: [
    { label: "학술 동아리 가입", ok: { spec: 10, network: 5 }, okMsg: "스터디하며 실력이 늘었다." },
    { label: "밴드·운동 동아리 가입", ok: { network: 15, mental: 10, gpa: -0.1 }, okMsg: "평생 친구들을 만났다!" },
    { label: "동아리는 패스", ok: { gpa: 0.1 }, okMsg: "조용한 학기를 보냈다." },
  ]},
  { title: "🚌 과 MT 공지", text: "과 단톡방에 MT 공지가 올라왔다. 참가비는 5만원.", choices: [
    { label: "간다!", ok: { network: 15, money: -5, mental: 5 }, okMsg: "동기들과 엄청 친해졌다." },
    { label: "안 간다", ok: { network: -5, gpa: 0.05 }, okMsg: "과제를 끝냈지만 단톡방 드립을 못 알아듣게 됐다." },
  ]},
  { title: "💸 통장이 텅장", text: "이번 달 용돈이 바닥났다.", choices: [
    { label: "한대앞 편의점 알바", ok: { money: 20, gpa: -0.1, mental: -5 }, okMsg: "20만원을 벌었다." },
    { label: "과외 구하기 (50%)", p: 0.5, ok: { money: 40 }, okMsg: "좋은 과외를 구해서 40만원을 벌었다!", fail: { mental: -5 }, failMsg: "연락이 오지 않는다..." },
    { label: "부모님께 연락", ok: { money: 10, mental: -5 }, okMsg: "잔소리와 함께 10만원이 들어왔다." },
  ]},
  { title: "🏆 공모전 공고", text: "상금 300만원짜리 공모전 포스터를 봤다.", choices: [
    { label: "팀을 꾸려 도전 (30%)", p: 0.3, ok: { spec: 30, money: 30, network: 10 }, okMsg: "대상 수상! 상금을 나눠 가졌다.", fail: { spec: 5, network: 5 }, failMsg: "수상은 못 했지만 좋은 경험이었다." },
    { label: "혼자 도전 (15%)", p: 0.15, ok: { spec: 40, money: 60 }, okMsg: "혼자서 대상을 받았다! 전설이 됐다.", fail: { spec: 5, mental: -10 }, failMsg: "혼자는 역시 힘들었다..." },
    { label: "패스", ok: { mental: 5 }, okMsg: "푹 쉬었다." },
  ]},
  { title: "🚍 셔틀버스를 놓쳤다", text: "1교시 전공 시험인데 셔틀이 눈앞에서 떠났다.", choices: [
    { label: "뛰어간다 (60%)", p: 0.6, ok: { mental: 5 }, okMsg: "아슬아슬 세이프!", fail: { gpa: -0.2 }, failMsg: "지각해서 시험 시간이 부족했다." },
    { label: "택시를 탄다", ok: { money: -2 }, okMsg: "돈은 아깝지만 늦지 않았다." },
  ]},
  { title: "💌 두근두근", text: "같은 수업 듣는 사람이 자꾸 눈에 밟힌다.", choices: [
    { label: "고백한다 (35%)", p: 0.35, ok: { mental: 25 }, okMsg: "CC가 되었다! 캠퍼스가 핑크빛이다.", fail: { mental: -15 }, failMsg: "정중하게 거절당했다... 그 수업이 지옥이 됐다." },
    { label: "좋은 친구로 지낸다", ok: { network: 5 }, okMsg: "든든한 친구가 생겼다." },
  ]},
  { title: "✈️ 교환학생 모집", text: "해외 교환학생 모집 공고가 떴다. 학점이 높을수록 유리하다.", choices: [
    { label: "지원한다", p: (s) => Math.min(0.9, s.gpa / 5), ok: { spec: 25, network: 15, money: -20, mental: 10 }, okMsg: "합격! 한 학기를 해외에서 보냈다.", fail: { mental: -5 }, failMsg: "학점 컷에 걸려 떨어졌다." },
    { label: "국내에서 열심히", ok: { gpa: 0.15 }, okMsg: "학점 관리에 집중했다." },
  ]},
  { title: "🏢 인턴십 기회", text: "학교 현장실습 프로그램 공고가 떴다. 스펙이 높을수록 유리하다.", choices: [
    { label: "지원한다", p: (s) => Math.min(0.9, 0.15 + s.spec / 150), ok: { spec: 30, network: 10, money: 30 }, okMsg: "인턴 합격! 실무 경험과 월급을 얻었다.", fail: { mental: -5 }, failMsg: "서류에서 떨어졌다." },
    { label: "이번엔 패스", ok: { mental: 5 }, okMsg: "다음 기회를 노리기로 했다." },
  ]},
  { title: "👥 팀플 무임승차", text: "팀플 조원 두 명이 연락이 안 된다.", choices: [
    { label: "혼자 다 한다", ok: { gpa: 0.2, mental: -15 }, okMsg: "A+를 받았지만 영혼이 털렸다." },
    { label: "교수님께 말씀드린다 (60%)", p: 0.6, ok: { gpa: 0.15 }, okMsg: "교수님이 기여도를 반영해주셨다.", fail: { gpa: -0.1, network: -5 }, failMsg: "조원들과 사이만 나빠졌다." },
    { label: "나도 손 놓는다", ok: { gpa: -0.3, mental: 5 }, okMsg: "평화로웠지만 C를 받았다." },
  ]},
  { title: "🎓 장학금 신청", text: "성적 장학금 신청 기간이다.", choices: [
    { label: "신청한다", p: (s) => Math.min(0.95, Math.max(0.05, (s.gpa - 3) / 1.5)), ok: { money: 40, mental: 10 }, okMsg: "장학금을 받았다! 등록금 걱정 끝.", fail: { mental: -3 }, failMsg: "아쉽게 컷에 못 들었다." },
    { label: "어차피 안 될 거야", ok: {}, okMsg: "신청하지 않았다." },
  ]},
  { title: "🎉 에리카 축제", text: "축제 시즌! 캠퍼스가 들썩인다.", choices: [
    { label: "연예인 공연 보러 가기", ok: { mental: 15, money: -3 }, okMsg: "떼창하며 스트레스를 날렸다." },
    { label: "과 주점 운영하기", ok: { network: 15, money: 5, gpa: -0.1 }, okMsg: "선후배와 끈끈해졌다." },
    { label: "도서관에 간다", ok: { gpa: 0.1, mental: -5 }, okMsg: "텅 빈 도서관에서 공부했다." },
  ]},
  { title: "🔬 교수님 연구실", text: "전공 교수님이 학부연구생을 해보지 않겠냐고 물으신다.", choices: [
    { label: "들어간다", ok: { spec: 20, gpa: 0.1, mental: -10 }, okMsg: "논문 공저자에 이름을 올렸다." },
    { label: "정중히 거절", ok: { mental: 5 }, okMsg: "자유를 지켰다." },
  ]},
  { title: "🤔 휴학 고민", text: "번아웃이 온 것 같다.", choices: [
    { label: "휴학하고 자격증 따기", ok: { spec: 20, mental: 15, money: -10 }, okMsg: "자격증 2개를 따고 돌아왔다." },
    { label: "휴학하고 세계여행", ok: { mental: 30, network: 5, money: -30 }, okMsg: "인생관이 바뀌었다." },
    { label: "버틴다", ok: { gpa: 0.1, mental: -10 }, okMsg: "꾸역꾸역 학기를 마쳤다." },
  ]},
];

// 아주 드물게 나오는 특별 이벤트
const RARE_EVENTS = [
  { title: "🍀 로또 1등?!", text: "편의점에서 재미로 산 로또 번호가... 하나씩 맞기 시작한다.", choices: [
    { label: "떨리는 손으로 확인한다", p: 1 / 8145060, ok: { money: 2000000, mental: 50 }, okMsg: "로또 1등 당첨!!! 인생 역전!", fail: { mental: -2 }, failMsg: "번호 하나 차이로 꽝..." },
  ]},
  { title: "🌟 길거리 캐스팅", text: "한대앞역에서 누군가 명함을 건넨다.", choices: [
    { label: "연락해본다 (5%)", p: 0.05, ok: { network: 40, money: 50, mental: 20 }, okMsg: "광고 모델로 데뷔했다!", fail: { mental: -5 }, failMsg: "알고 보니 다단계였다. 도망쳤다." },
    { label: "무시한다", ok: {}, okMsg: "가던 길을 갔다." },
  ]},
];

// 취업 전략
const JOB_PATHS = [
  { key: "big", label: "🏢 대기업 공채", chance: (s) => clamp01(0.05 + s.gpa / 15 + s.spec / 250 + s.network / 600) },
  { key: "public", label: "🏛️ 공기업 준비", chance: (s) => clamp01(0.1 + s.gpa / 10 + s.mental / 500) },
  { key: "startup", label: "🚀 창업 도전", chance: (s) => clamp01(0.02 + s.spec / 400 + s.network / 300 + Math.max(0, s.money) / 2000) },
  { key: "grad", label: "🎓 대학원 진학", chance: (s) => clamp01(0.2 + s.gpa / 8 + s.spec / 400) },
];

