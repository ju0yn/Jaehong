// 에리카에서 살아남기 — 게임 데이터 (학과, 집안, 이벤트)
//
// 이벤트 형식
//   pool   : 나오는 시기 (univ 대학 / military 군대 / grad 대학원 / work 직장 / life 일상 / old 노년)
//   when(S): 나올 수 있는 조건   weight: 나올 가능성(기본 1)   once: 인생에서 한 번만
//   cooldown: 다시 나오기까지 쉬는 턴 수(기본 18턴 = 6년)   max: 한 인생에서 최대 횟수(기본 3번)   urgent: 조건이 맞으면 바로 나옴
//   choices[].p    : 성공 확률 (숫자 또는 S를 받는 함수). 없으면 항상 ok
//   choices[].show : 이 선택지를 보여줄 조건
//   ok / fail      : { fx: 능력치 변화, run(S): 특별한 처리, msg: 결과 문장(문자열 또는 함수) }
//   능력치: health 건강, happy 행복, smart 지능, looks 매력, social 인맥, money 돈(만원), gpa 학점, spec 스펙

// 한양대학교 ERICA 2026학년도 모집단위 (정시 모집요강 기준, 10개 대학 · 42개 학과/전공)
//   role: 졸업 후 직업 이름에 쓰여요   years: 수업 연한(기본 4년)   titles: 직장 종류별 직업 이름을 따로 정할 때
const DEPTS = [
  // ---------- 공학대학 ----------
  { college: "공학대학", name: "건축학부 건축학전공", icon: "🏛️", role: "건축가", bonus: { spec: 5, happy: -5 }, years: 5 },
  { college: "공학대학", name: "건축학부 건축공학전공", icon: "🏗️", role: "건축공학 엔지니어", bonus: { spec: 5 } },
  { college: "공학대학", name: "건설환경공학과", icon: "🌉", role: "토목 엔지니어", bonus: { health: 5 } },
  { college: "공학대학", name: "교통·물류공학과", icon: "🚚", role: "물류 전문가", bonus: { social: 5 } },
  { college: "공학대학", name: "전자공학부", icon: "🔌", role: "전자 엔지니어", bonus: { smart: 6 } },
  { college: "공학대학", name: "배터리소재화학공학과", icon: "🔋", role: "배터리 연구원", bonus: { smart: 6 } },
  { college: "공학대학", name: "기계공학과", icon: "⚙️", role: "기계 설계 엔지니어", bonus: { health: 5 } },
  { college: "공학대학", name: "산업경영공학과", icon: "📊", role: "생산관리 엔지니어", bonus: { social: 6 } },
  { college: "공학대학", name: "로봇공학과", icon: "🦾", role: "로봇 엔지니어", bonus: { smart: 5, spec: 3 } },
  { college: "공학대학", name: "에너지바이오학과", icon: "🌱", role: "에너지 연구원", bonus: { smart: 5 } },
  { college: "공학대학", name: "해양융합공학과", icon: "🌊", role: "해양 엔지니어", bonus: { health: 6 } },
  { college: "공학대학", name: "융합시스템공학과", icon: "🛠️", role: "시스템 엔지니어", bonus: { spec: 6 } },
  { college: "공학대학", name: "스마트융합공학부", icon: "🏭", role: "스마트팩토리 엔지니어", bonus: { spec: 8 } },
  // ---------- 소프트웨어융합대학 ----------
  { college: "소프트웨어융합대학", name: "컴퓨터학부 컴퓨터전공", icon: "💻", role: "개발자", bonus: { smart: 5 } },
  { college: "소프트웨어융합대학", name: "컴퓨터학부 지능형클라우드전공", icon: "☁️", role: "클라우드 엔지니어", bonus: { smart: 5 } },
  { college: "소프트웨어융합대학", name: "ICT융합학부 데이터인텔리전스전공", icon: "📈", role: "데이터 분석가", bonus: { smart: 6 } },
  { college: "소프트웨어융합대학", name: "ICT융합학부 디자인컨버전스전공", icon: "🖥️", role: "UX 엔지니어", bonus: { looks: 4, smart: 3 } },
  { college: "소프트웨어융합대학", name: "인공지능학과", icon: "🤖", role: "AI 엔지니어", bonus: { smart: 8 } },
  { college: "소프트웨어융합대학", name: "수리데이터사이언스학과", icon: "🔢", role: "데이터 사이언티스트", bonus: { smart: 8 } },
  // ---------- 약학대학 ----------
  { college: "약학대학", name: "약학과", icon: "💊", role: "약사", bonus: { smart: 10, happy: -5 }, years: 6, pharm: true },
  // ---------- 첨단융합대학 ----------
  { college: "첨단융합대학", name: "차세대반도체융합공학부 신소재·반도체공학전공", icon: "💾", role: "반도체 엔지니어", bonus: { smart: 6, spec: 3 } },
  { college: "첨단융합대학", name: "차세대반도체융합공학부 반도체·디스플레이공학전공", icon: "📺", role: "디스플레이 엔지니어", bonus: { smart: 6, spec: 3 } },
  { college: "첨단융합대학", name: "바이오신약융합학부 분자의약전공", icon: "🧬", role: "신약 연구원", bonus: { smart: 7 } },
  { college: "첨단융합대학", name: "바이오신약융합학부 바이오나노공학전공", icon: "🔬", role: "바이오 엔지니어", bonus: { smart: 7 } },
  { college: "첨단융합대학", name: "국방지능정보융합공학부 지능정보양자공학전공", icon: "⚛️", role: "양자 연구원", bonus: { smart: 8 } },
  { college: "첨단융합대학", name: "국방지능정보융합공학부 국방전략기술공학과", icon: "🛡️", role: "국방 연구원", bonus: { health: 5, spec: 5 } },
  // ---------- 글로벌문화통상대학 ----------
  { college: "글로벌문화통상대학", name: "글로벌문화통상학부", icon: "🌏", role: "해외영업 전문가", bonus: { social: 8 } },
  // ---------- 커뮤니케이션&컬처대학 ----------
  { college: "커뮤니케이션&컬처대학", name: "광고홍보학과", icon: "📣", role: "마케터", bonus: { social: 8 } },
  { college: "커뮤니케이션&컬처대학", name: "미디어학과", icon: "🎥", role: "PD", bonus: { social: 6, looks: 3 } },
  { college: "커뮤니케이션&컬처대학", name: "문화인류학과", icon: "🗿", role: "리서처", bonus: { happy: 8 } },
  { college: "커뮤니케이션&컬처대학", name: "문화콘텐츠학과", icon: "🎬", role: "콘텐츠 기획자", bonus: { happy: 5, social: 4 } },
  // ---------- 경상대학 ----------
  { college: "경상대학", name: "경제학부", icon: "💹", role: "이코노미스트", bonus: { smart: 6 } },
  { college: "경상대학", name: "경영학부", icon: "📈", role: "기획자", bonus: { social: 10 } },
  { college: "경상대학", name: "보험계리학과", icon: "🧮", role: "보험계리사", bonus: { smart: 7 } },
  { college: "경상대학", name: "회계세무학과", icon: "🧾", role: "회계사", bonus: { smart: 6, spec: 3 } },
  // ---------- 디자인대학 ----------
  { college: "디자인대학", name: "주얼리·패션디자인학과", icon: "💍", role: "패션 디자이너", bonus: { looks: 8 } },
  { college: "디자인대학", name: "융합디자인학부", icon: "🎨", role: "UX 디자이너", bonus: { looks: 5 } },
  { college: "디자인대학", name: "영상디자인학과", icon: "🎞️", role: "영상 디자이너", bonus: { looks: 4, happy: 3 } },
  // ---------- 예체능대학 ----------
  { college: "예체능대학", name: "스포츠과학부", icon: "⚽", role: "스포츠 트레이너", bonus: { health: 12 },
    titles: { big: "프로구단 트레이너", mid: "스포츠센터 트레이너", small: "체육관 코치" } },
  { college: "예체능대학", name: "무용예술학과", icon: "💃", role: "무용수", bonus: { health: 8, looks: 5 },
    titles: { big: "국립무용단 단원", mid: "무용단 단원", small: "무용학원 강사" } },
  { college: "예체능대학", name: "실용음악학과", icon: "🎸", role: "뮤지션", bonus: { looks: 5, happy: 5 },
    titles: { big: "대형 기획사 소속 뮤지션", mid: "세션 뮤지션", small: "실용음악 학원 강사" } },
  // ---------- LIONS칼리지 (자율전공: 2학년 때 전공을 골라요) ----------
  { college: "LIONS칼리지", name: "LIONS자율전공학부", icon: "🦁", role: "기획자", bonus: { happy: 5, social: 3 }, lions: true },
];

// 태어난 집안 (p = 뽑힐 확률, money = 시작 자금, allowance = 대학 때 매년 용돈, inherit = 상속 기대액, 단위: 만원)
const FAMILIES = [
  { key: "gold",   name: "금수저", emoji: "🥇", p: 0.05, money: 5000, allowance: 3000, inherit: 300000, desc: "부모님이 건물주" },
  { key: "silver", name: "은수저", emoji: "🥈", p: 0.20, money: 1500, allowance: 1500, inherit: 50000,  desc: "넉넉한 집안" },
  { key: "normal", name: "평범",   emoji: "🏠", p: 0.55, money: 300,  allowance: 800,  inherit: 10000,  desc: "평범한 중산층" },
  { key: "dirt",   name: "흙수저", emoji: "🧱", p: 0.20, money: 0,    allowance: 0,    inherit: 0,      desc: "스스로 길을 열어야 해요" },
];

// 입학 나이 20~32세 (w = 가중치, 합계 100)
const ENROLL_AGES = [
  { age: 20, w: 62 }, { age: 21, w: 12 }, { age: 22, w: 6 }, { age: 23, w: 4 },
  { age: 24, w: 3 }, { age: 25, w: 3 }, { age: 26, w: 2 }, { age: 27, w: 2 }, { age: 28, w: 2 },
  { age: 29, w: 1 }, { age: 30, w: 1 }, { age: 31, w: 1 }, { age: 32, w: 1 },
];

// 연인·배우자 이름 후보 (60개). 최근 인생에서 만난 이름과 헤어진 사람 이름은 피해서 골라요
const NAMES = [
  "지우", "유진", "하늘", "수빈", "지민", "주원", "서진", "민서", "윤서", "예린", "시온", "도윤", "하린", "은호", "소율", "태이", "다온", "이안",
  "서연", "지호", "민준", "하윤", "서준", "지안", "예준", "채원", "도현", "수아", "건우", "지유", "우진", "다은", "현우", "서윤", "준서", "아린",
  "시우", "나윤", "연우", "하은", "승민", "유나", "지훈", "소윤", "태윤", "가은", "민재", "로아", "성현", "채은", "정우", "다인", "준혁", "세아",
  "한결", "나래", "보람", "새봄", "가람", "누리",
];

// 자주 쓰는 확률 계산
const pAge = (S) => (S.age < 35 ? 0.85 : S.age < 40 ? 0.7 : S.age < 44 ? 0.45 : 0.15);
const kidAge = (S, c) => S.age - c.born;

const EVENTS = [
  // ======================= 대학 =======================
  { id: "midterm", pool: "univ", title: "📖 중간고사 D-7", text: "벌써 중간고사가 일주일 남았다.", choices: [
    { label: "도서관에서 밤샘 공부", ok: { fx: { gpa: 0.3, health: -5, smart: 2 }, msg: "성적은 올랐지만 다크서클이 생겼다." } },
    { label: "적당히 하고 잠은 잔다", ok: { fx: { gpa: 0.1, happy: 3 }, msg: "무난하게 시험을 봤다." } },
    { label: "전날 벼락치기", p: (S) => clampP(0.2 + S.smart / 200), ok: { fx: { gpa: 0.3 }, msg: "찍은 문제가 다 나왔다! 천재인가?" }, fail: { fx: { gpa: -0.4, happy: -5 }, msg: "백지를 내고 나왔다..." } },
  ]},
  { id: "club", pool: "univ", once: true, title: "🎸 동아리 모집 기간", text: "학생회관 앞이 동아리 홍보로 북적인다.", choices: [
    { label: "학술 동아리", ok: { fx: { spec: 10, smart: 3, social: 5 }, msg: "스터디하며 실력이 늘었다." } },
    { label: "밴드·운동 동아리", ok: { fx: { social: 15, happy: 10, gpa: -0.1 }, msg: "평생 친구들을 만났다!" } },
    { label: "동아리는 패스", ok: { fx: { gpa: 0.1 }, msg: "조용한 학기를 보냈다." } },
  ]},
  { id: "mt", pool: "univ", title: "🚌 과 MT 공지", text: "과 단톡방에 MT 공지가 올라왔다. 참가비는 5만원.", choices: [
    { label: "간다!", ok: { fx: { social: 12, money: -5, happy: 5, health: -2 }, msg: "동기들과 엄청 친해졌다." } },
    { label: "안 간다", ok: { fx: { social: -5, gpa: 0.05 }, msg: "과제를 끝냈지만 단톡방 드립을 못 알아듣게 됐다." } },
  ]},
  { id: "parttime", pool: "univ", title: "💸 통장이 텅장", text: "이번 달 생활비가 바닥났다.", choices: [
    { label: "한대앞 편의점 알바", ok: { fx: { money: 300, gpa: -0.1, health: -3 }, msg: "한 학기 동안 300만 원을 벌었다." } },
    { label: "과외 구하기", p: 0.5, ok: { fx: { money: 600 }, msg: "좋은 과외를 구해서 600만 원을 벌었다!" }, fail: { fx: { happy: -5 }, msg: "연락이 오지 않는다..." } },
    { label: "부모님께 연락", show: (S) => S.family.key !== "dirt", ok: { fx: { money: 100, happy: -3 }, msg: "잔소리와 함께 100만 원이 들어왔다." } },
  ]},
  { id: "contest", pool: "univ", title: "🏆 공모전 공고", text: "상금 300만 원짜리 공모전 포스터를 봤다.", choices: [
    { label: "팀을 꾸려 도전", p: (S) => clampP(0.15 + S.spec / 300 + S.smart / 400), ok: { fx: { spec: 25, money: 100, social: 8 }, msg: "대상 수상! 상금을 나눠 가졌다." }, fail: { fx: { spec: 5, social: 5 }, msg: "수상은 못 했지만 좋은 경험이었다." } },
    { label: "혼자 도전", p: (S) => clampP(0.05 + S.smart / 400), ok: { fx: { spec: 35, money: 300 }, msg: "혼자서 대상을 받았다! 과의 전설이 됐다." }, fail: { fx: { spec: 3, happy: -8 }, msg: "혼자는 역시 힘들었다..." } },
    { label: "패스", ok: { fx: { happy: 3 }, msg: "푹 쉬었다." } },
  ]},
  { id: "shuttle", pool: "univ", title: "🚍 셔틀을 놓쳤다", text: "1교시 전공 시험인데 한대앞역 셔틀이 눈앞에서 떠났다.", choices: [
    { label: "캠퍼스까지 뛴다", p: (S) => clampP(0.3 + S.health / 200), ok: { fx: { health: 2 }, msg: "아슬아슬 세이프!" }, fail: { fx: { gpa: -0.2 }, msg: "지각해서 시험 시간이 부족했다." } },
    { label: "택시를 탄다", ok: { fx: { money: -2 }, msg: "돈은 아깝지만 늦지 않았다." } },
  ]},
  { id: "crush", pool: "univ", when: (S) => !S.partner, weight: 1.5, title: "💌 두근두근", text: "같은 수업 듣는 사람이 자꾸 눈에 밟힌다.", choices: [
    { label: "고백한다", p: (S) => clampP(0.2 + S.looks / 250 + S.social / 400), ok: { fx: { happy: 20 }, run: (S) => setPartner(S), msg: (S) => `${j(S.partner.name, "과", "와")} CC가 되었다! 캠퍼스가 핑크빛이다.` }, fail: { fx: { happy: -12 }, msg: "정중하게 거절당했다... 그 수업이 지옥이 됐다." } },
    { label: "좋은 친구로 지낸다", ok: { fx: { social: 5 }, msg: "든든한 친구가 생겼다." } },
  ]},
  { id: "exchange", pool: "univ", once: true, title: "✈️ 교환학생 모집", text: "해외 교환학생 모집 공고가 떴다. 학점이 높을수록 유리하다.", choices: [
    { label: "지원한다", p: (S) => clampP(S.gpa / 5), ok: { fx: { spec: 20, social: 12, money: -800, happy: 12 }, msg: "합격! 한 학기를 해외에서 보냈다." }, fail: { fx: { happy: -5 }, msg: "학점 컷에 걸려 떨어졌다." } },
    { label: "국내에서 열심히", ok: { fx: { gpa: 0.15 }, msg: "학점 관리에 집중했다." } },
  ]},
  { id: "intern", pool: "univ", when: (S) => S.univYear >= 2, title: "🏢 현장실습 기회", text: "학연산 클러스터 입주 기업에서 인턴을 뽑는다.", choices: [
    { label: "지원한다", p: (S) => clampP(0.15 + S.spec / 150 + S.gpa / 20), ok: { fx: { spec: 25, social: 10, money: 600 }, msg: "인턴 합격! 실무 경험과 월급을 얻었다." }, fail: { fx: { happy: -5 }, msg: "서류에서 떨어졌다." } },
    { label: "이번엔 패스", ok: { fx: { happy: 3 }, msg: "다음 기회를 노리기로 했다." } },
  ]},
  { id: "team", pool: "univ", title: "👥 팀플 무임승차", text: "팀플 조원 두 명이 연락이 안 된다.", choices: [
    { label: "혼자 다 한다", ok: { fx: { gpa: 0.2, happy: -10, health: -3 }, msg: "A+를 받았지만 영혼이 털렸다." } },
    { label: "교수님께 말씀드린다", p: 0.6, ok: { fx: { gpa: 0.15 }, msg: "교수님이 기여도를 반영해주셨다." }, fail: { fx: { gpa: -0.1, social: -5 }, msg: "조원들과 사이만 나빠졌다." } },
    { label: "나도 손 놓는다", ok: { fx: { gpa: -0.3, happy: 5 }, msg: "평화로웠지만 C를 받았다." } },
  ]},
  { id: "scholar", pool: "univ", title: "🎓 장학금 신청", text: "성적 장학금 신청 기간이다.", choices: [
    { label: "신청한다", p: (S) => clampP((S.gpa - 3) / 1.5), ok: { fx: { money: 400, happy: 10 }, msg: "장학금을 받았다! 등록금 걱정 끝." }, fail: { fx: { happy: -3 }, msg: "아쉽게 컷에 못 들었다." } },
    { label: "어차피 안 될 거야", ok: { msg: "신청하지 않았다." } },
  ]},
  { id: "festival", pool: "univ", title: "🎉 에리카 축제", text: "축제 시즌! 캠퍼스가 들썩인다.", choices: [
    { label: "연예인 공연 보러 가기", ok: { fx: { happy: 12, money: -3 }, msg: "떼창하며 스트레스를 날렸다." } },
    { label: "과 주점 운영하기", ok: { fx: { social: 12, money: 10, gpa: -0.1 }, msg: "선후배와 끈끈해졌다." } },
    { label: "도서관에 간다", ok: { fx: { gpa: 0.1, happy: -5 }, msg: "텅 빈 도서관에서 공부했다." } },
  ]},
  { id: "lab", pool: "univ", once: true, when: (S) => S.univYear >= 2, title: "🔬 학부연구생 제안", text: "전공 교수님이 연구실에 들어오지 않겠냐고 물으신다.", choices: [
    { label: "들어간다", ok: { fx: { spec: 20, smart: 5, happy: -8 }, run: (S) => { S.labExp = true; }, msg: "논문 공저자에 이름을 올렸다." } },
    { label: "정중히 거절", ok: { fx: { happy: 5 }, msg: "자유를 지켰다." } },
  ]},
  { id: "double", pool: "univ", once: true, title: "📚 복수전공 고민", text: "다른 전공도 함께 공부해볼까?", choices: [
    { label: "복수전공 신청", ok: { fx: { spec: 15, smart: 5, gpa: -0.15, happy: -5 }, msg: "두 개의 전공을 갖게 됐다." } },
    { label: "본전공에 집중", ok: { fx: { gpa: 0.15 }, msg: "전공 성적이 올랐다." } },
  ]},
  { id: "council", pool: "univ", once: true, title: "🗳️ 학생회 선거", text: "과 학생회장 후보로 나가보라는 권유를 받았다.", choices: [
    { label: "출마한다", p: (S) => clampP(0.25 + S.social / 150), ok: { fx: { social: 20, spec: 8, gpa: -0.1 }, msg: "당선! 과의 얼굴이 되었다." }, fail: { fx: { happy: -8, social: 5 }, msg: "아쉽게 낙선했다." } },
    { label: "사양한다", ok: { fx: { gpa: 0.05 }, msg: "조용히 학교를 다녔다." } },
  ]},

  // ======================= 군대 =======================
  { id: "bootcamp", pool: "military", once: true, title: "🪖 훈련소 입소", text: "머리를 짧게 자르고 훈련소에 들어왔다.", choices: [
    { label: "모든 훈련에 열심히", ok: { fx: { health: 10, happy: -5 }, msg: "체력이 눈에 띄게 좋아졌다." } },
    { label: "적당히 묻어간다", ok: { fx: { happy: 2 }, msg: "무난하게 수료했다." } },
  ]},
  { id: "assign", pool: "military", once: true, title: "📦 자대 배치", text: "운명의 자대 배치 날이다.", choices: [
    { label: "결과를 확인한다", p: 0.3, ok: { fx: { happy: 10, smart: 3 }, msg: "행정병 꿀보직! 남는 시간에 자격증도 땄다." }, fail: { fx: { health: 8, happy: -10 }, msg: "최전방 GOP 배치... 몸은 튼튼해졌다." } },
  ]},
  { id: "vacation", pool: "military", title: "🎖️ 포상휴가 기회", text: "사격 대회 우승자에게 포상휴가를 준다고 한다.", choices: [
    { label: "도전한다", p: 0.3, ok: { fx: { happy: 15 }, msg: "포상휴가 획득! 집밥이 최고다." }, fail: { fx: { happy: -3 }, msg: "아깝게 2등이었다." } },
    { label: "개인정비 시간에 공부", ok: { fx: { smart: 5, spec: 5 }, msg: "전역 후를 준비했다." } },
  ]},

  // ======================= 대학원 =======================
  { id: "paper", pool: "grad", title: "📝 논문 마감 D-3", text: "학회 논문 마감이 코앞이다.", choices: [
    { label: "밤새서 완성한다", p: (S) => clampP(0.35 + S.smart / 200), ok: { fx: { spec: 25, health: -8 }, msg: "논문이 학회에 채택됐다!" }, fail: { fx: { spec: 5, health: -8, happy: -10 }, msg: "리젝... 리뷰어 2번이 너무했다." } },
    { label: "다음 학회를 노린다", ok: { fx: { happy: 3 }, msg: "한숨 돌렸다." } },
  ]},
  { id: "profproject", pool: "grad", title: "🧑‍🏫 교수님의 부탁", text: "교수님이 기업 과제를 하나 더 맡아달라고 하신다.", choices: [
    { label: "맡는다", ok: { fx: { spec: 12, social: 8, health: -6, money: 300 }, msg: "인건비가 조금 늘었고 기업 인맥이 생겼다." } },
    { label: "거절한다", p: 0.5, ok: { fx: { happy: 5 }, msg: "교수님이 쿨하게 이해해주셨다." }, fail: { fx: { happy: -10 }, msg: "연구실 분위기가 싸해졌다." } },
  ]},
  { id: "conference", pool: "grad", title: "🌍 해외 학회 발표", text: "해외 학회에서 발표할 기회가 생겼다.", choices: [
    { label: "영어 발표 도전", p: (S) => clampP(0.4 + S.smart / 250), ok: { fx: { spec: 20, social: 12, happy: 10 }, msg: "발표가 끝나고 질문이 쏟아졌다. 해외 연구자와 인맥이 생겼다!" }, fail: { fx: { spec: 8, happy: -5 }, msg: "긴장해서 말이 꼬였다. 그래도 경험이다." } },
  ]},
  { id: "slump", pool: "grad", title: "😶 연구 슬럼프", text: "실험이 몇 달째 안 된다. 이 길이 맞는 걸까?", choices: [
    { label: "버틴다", ok: { fx: { happy: -12, spec: 8 }, msg: "결국 실험이 성공했다. 눈물이 났다." } },
    { label: "자퇴하고 취업한다", ok: { run: () => afterGraduation("jobhunt"), fx: { happy: 10 }, msg: "대학원을 그만두고 취업 준비를 시작했다." } },
  ]},

  // ======================= 직장 =======================
  { id: "hoesik", pool: "work", title: "🍻 회식", text: "부장님이 오늘 회식이라고 하신다.", choices: [
    { label: "끝까지 달린다", ok: { fx: { social: 10, health: -6 }, msg: "부장님의 신임을 얻었다. 다음 날 출근이 지옥이었다." } },
    { label: "1차만 하고 빠진다", ok: { fx: { social: 3 }, msg: "적당히 눈도장만 찍었다." } },
    { label: "선약이 있다고 한다", ok: { fx: { happy: 5, social: -5 }, msg: "칼퇴의 기쁨!" } },
  ]},
  { id: "overtime", pool: "work", title: "🌙 야근 지옥", text: "큰 프로젝트 마감으로 한 달째 야근 중이다.", choices: [
    { label: "끝까지 책임진다", ok: { fx: { spec: 10, health: -10, happy: -8, money: 300 }, msg: "야근수당과 함께 인정을 받았다." } },
    { label: "업무 재분배를 요청한다", p: 0.55, ok: { fx: { happy: 5 }, msg: "팀장님이 일을 나눠주셨다." }, fail: { fx: { social: -8 }, msg: "눈치 없는 사람이 되었다." } },
  ]},
  { id: "boss", pool: "work", title: "😤 상사와의 갈등", text: "상사가 내 기획을 자기 것처럼 발표했다.", choices: [
    { label: "참는다", ok: { fx: { happy: -10 }, msg: "속이 쓰리지만 참았다." } },
    { label: "윗선에 이야기한다", p: (S) => clampP(0.3 + S.social / 200), ok: { fx: { spec: 10, social: 5 }, msg: "진실이 밝혀졌다. 내 평판이 올라갔다." }, fail: { fx: { social: -10, happy: -10 }, msg: "오히려 미운털이 박혔다." } },
  ]},
  { id: "offer", pool: "work", when: (S) => S.job && S.job.type !== "prof", title: "📩 이직 제안", text: "헤드헌터에게서 연봉 25% 인상 조건의 이직 제안이 왔다.", choices: [
    { label: "이직한다", p: (S) => clampP(0.4 + S.spec / 200), ok: { run: (S) => { S.job.salary = Math.round(S.job.salary * 1.25); S.job.company = (S.job.company || 1) + 1; }, fx: { happy: 8 }, msg: "새 회사로 옮겼다. 연봉이 크게 올랐다!" }, fail: { fx: { happy: -5 }, msg: "최종 면접에서 떨어졌다." } },
    { label: "의리를 지킨다", ok: { fx: { social: 5 }, msg: "지금 회사에 남기로 했다." } },
  ]},
  { id: "layoff", pool: "work", weight: 0.5, when: (S) => S.job && ["big", "mid", "small"].includes(S.job.type), title: "📉 구조조정 칼바람", text: "회사가 어렵다며 희망퇴직을 받는다는 소문이 돈다.", choices: [
    { label: "버틴다", p: (S) => clampP(0.55 + S.social / 300 + S.spec / 400), ok: { fx: { happy: -5 }, msg: "살아남았다. 휴..." }, fail: { run: (S) => loseJob(S), fx: { happy: -20, money: 1000 }, msg: "결국 회사를 떠나게 됐다. 위로금을 받았다." } },
    { label: "희망퇴직 신청", ok: { run: (S) => loseJob(S), fx: { money: 3000, happy: -5 }, msg: "두둑한 위로금을 받고 새 출발을 준비한다." } },
  ]},
  { id: "bigproject", pool: "work", when: (S) => S.job && ["big", "mid", "small", "research"].includes(S.job.type) && S.job.rank < S.job.ranks.length - 1, title: "🚀 사운이 걸린 프로젝트", text: "회사의 명운이 걸린 프로젝트 리더 자리가 비었다.", choices: [
    { label: "리더를 맡는다", p: (S) => clampP(0.3 + S.smart / 300 + S.spec / 300), ok: { run: (S) => promote(S), fx: { happy: 10 }, msg: (S) => `프로젝트 대성공! 특진해서 ${j(S.job.ranks[S.job.rank], "이", "가")} 되었다.` }, fail: { fx: { happy: -15, social: -5 }, msg: "프로젝트가 엎어졌다. 한동안 눈치가 보였다." } },
    { label: "팀원으로 돕는다", ok: { fx: { social: 5, spec: 5 }, msg: "든든한 팀원으로 인정받았다." } },
  ]},
  { id: "abroad", pool: "work", once: true, title: "🌏 해외 파견", text: "해외 지사에 3년간 파견 갈 사람을 찾는다.", choices: [
    { label: "간다", ok: { fx: { spec: 20, social: 10, money: 2000, happy: 5 }, msg: "해외 근무 경력과 체재비를 얻었다." } },
    { label: "한국이 좋다", ok: { fx: { happy: 3 }, msg: "익숙한 일상을 지켰다." } },
  ]},
  { id: "burnout", pool: "work", when: (S) => S.happy < 45 || S.health < 45, weight: 2, title: "🔥 번아웃", text: "아침에 눈 뜨는 게 무섭다. 몸도 마음도 지쳤다.", choices: [
    { label: "휴직하고 쉰다", ok: { fx: { happy: 20, health: 15, money: -1000 }, msg: "1년을 쉬며 회복했다." } },
    { label: "상담을 받는다", ok: { fx: { happy: 10, money: -100 }, msg: "조금씩 나아지고 있다." } },
    { label: "그냥 버틴다", ok: { fx: { happy: -10, health: -10 }, msg: "더 지쳐버렸다..." } },
  ]},
  { id: "sidejob", pool: "work", title: "📹 부업의 유혹", text: "퇴근 후에 유튜브나 해볼까?", choices: [
    { label: "채널을 연다", p: 0.08, ok: { fx: { money: 5000, social: 15, happy: 15 }, run: (S) => S.badges.add("📹 인기 유튜버"), msg: "영상 하나가 터졌다! 구독자 30만 명!" }, fail: { fx: { happy: -3, health: -3 }, msg: "구독자 37명에서 멈췄다." } },
    { label: "퇴근 후엔 쉰다", ok: { fx: { happy: 5, health: 3 }, msg: "저녁이 있는 삶." } },
  ]},
  { id: "mba", pool: "work", once: true, when: (S) => S.age >= 30, title: "🎓 야간 대학원", text: "회사 지원으로 야간 MBA를 다닐 수 있다고 한다.", choices: [
    { label: "등록한다", ok: { fx: { smart: 8, spec: 12, social: 10, health: -5, money: -1500 }, msg: "주경야독 끝에 MBA를 땄다." } },
    { label: "지금도 바쁘다", ok: { fx: { happy: 3 }, msg: "다음 기회에." } },
  ]},

  // ======================= 일상 (나이·상황별) =======================
  { id: "blinddate", pool: "life", cooldown: 6, max: 6, weight: (S) => (S.age < 40 ? 4 : 0.8), when: (S) => !S.partner && S.age <= 60, title: "💘 소개팅 제안", text: "친구가 괜찮은 사람이 있다며 소개팅을 주선해줬다.", choices: [
    { label: "나가본다", p: (S) => clampP(0.25 + S.looks / 250 + S.social / 300), ok: { fx: { happy: 15 }, run: (S) => setPartner(S), msg: (S) => `${j(S.partner.name, "과", "와")} 연애를 시작했다! 💕` }, fail: { fx: { happy: -5, money: -10 }, msg: "밥값만 쓰고 연락이 끊겼다." } },
    { label: "지금은 연애할 때가 아니다", ok: { fx: { smart: 2 }, msg: "자기계발에 집중했다." } },
  ]},
  { id: "crisis", pool: "life", weight: 0.8, when: (S) => S.partner && !S.married && S.partner.years >= 1, title: "💔 연애 위기", text: (S) => `${j(S.partner.name, "과", "와")} 요즘 자주 다툰다.`, choices: [
    { label: "진지하게 대화한다", p: 0.6, ok: { fx: { happy: 5 }, msg: "서로를 더 이해하게 됐다." }, fail: { run: (S) => breakUp(S), fx: { happy: -20 }, msg: "결국 헤어졌다..." } },
    { label: "헤어진다", ok: { run: (S) => breakUp(S), fx: { happy: -10 }, msg: "이별을 선택했다." } },
  ]},
  { id: "propose", pool: "life", cooldown: 3, max: 5, weight: 6, when: (S) => S.partner && !S.married && S.partner.years >= (S.age >= 30 ? 1 : 2) && S.age >= 24 && S.age <= 60, title: "💍 결혼 고민", text: (S) => `${j(S.partner.name, "과", "와")} 만난 지 ${S.partner.years}년. 이제 결혼 이야기가 나온다.`, choices: [
    { label: "프로포즈한다", p: 0.8, ok: { run: (S) => marry(S), fx: { happy: 25 }, msg: (S) => `${j(S.partner.name, "과", "와")} 결혼했다! 💒 (결혼 비용 ${won(S.weddingCost)})` }, fail: { fx: { happy: -12 }, run: (S) => { S.partner.years = 1; }, msg: "아직은 이르다는 대답이 돌아왔다." } },
    { label: "조금 더 연애한다", ok: { fx: { happy: 3 }, msg: "지금이 좋다." } },
  ]},
  { id: "baby", pool: "life", cooldown: 3, max: 7, weight: (S) => (S.children.length === 0 ? 12 : S.children.length < 2 ? 7 : 2), when: (S) => S.married && !S.dink && S.age >= 24 && S.age <= 47 && S.children.length < 4, title: "👶 아이 계획", text: (S) => (S.children.length ? `벌써 아이가 ${S.children.length}명. 한 명 더?` : "배우자와 아이 이야기를 나눴다."), choices: [
    { label: "아이를 갖자", p: pAge, ok: { run: (S) => addChild(S), fx: { happy: 20, health: -3 }, msg: (S) => S.lastBirthMsg }, fail: { fx: { happy: -8 }, msg: "아직 소식이 없다..." } },
    { label: "둘이서 행복하게 (딩크)", show: (S) => S.children.length === 0, ok: { run: (S) => { S.dink = true; }, fx: { happy: 5 }, msg: "둘만의 인생을 살기로 했다." } },
    { label: "다음에 생각하자", ok: { msg: "조금 더 고민하기로 했다." } },
  ]},
  { id: "house", pool: "life", weight: 1.5, when: (S) => !S.house && S.age >= 27 && S.money >= 10000, title: "🏠 내 집 마련", text: "괜찮은 아파트가 5억 원에 나왔다. 대출을 받으면 살 수 있다.", choices: [
    { label: "영끌해서 산다", ok: { run: (S) => { S.money -= 50000; S.house = { value: 50000, bought: S.age }; S.badges.add("🏠 내 집 마련"); }, fx: { happy: 15 }, msg: "드디어 내 집이 생겼다! (대출 포함 5억 원)" } },
    { label: "전세로 버틴다", ok: { fx: { happy: -3 }, msg: "조금 더 모으기로 했다." } },
  ]},
  { id: "stock", pool: "life", when: (S) => S.money >= 1000 && S.age >= 22, title: "📈 주식 투자", text: (S) => `동료들이 다 주식 얘기뿐이다. 자산의 20%(${won(Math.round(S.money * 0.2))})를 넣어볼까?`, choices: [
    { label: "투자한다", p: 0.5, ok: { run: (S) => { S.lastGain = Math.round(S.money * 0.2 * 0.6); S.money += S.lastGain; }, fx: { happy: 8 }, msg: (S) => `수익률 +60%! ${won(S.lastGain)}을 벌었다.` }, fail: { run: (S) => { S.lastGain = Math.round(S.money * 0.2 * 0.4); S.money -= S.lastGain; }, fx: { happy: -8 }, msg: (S) => `물렸다... ${won(S.lastGain)} 손실.` } },
    { label: "예금이 최고다", ok: { fx: { money: 50 }, msg: "이자가 조금 붙었다." } },
  ]},
  { id: "coin", pool: "life", weight: 0.7, when: (S) => S.money >= 300 && S.age >= 20 && S.age <= 60, title: "🪙 코인 열풍", text: "친구가 이번 코인은 무조건 10배 간다고 한다.", choices: [
    { label: "자산 30% 몰빵", p: 0.2, ok: { run: (S) => { S.lastGain = Math.round(S.money * 0.3 * 4); S.money += S.lastGain; }, fx: { happy: 20 }, msg: (S) => `떡상! ${won(S.lastGain)}을 벌었다! 🚀` }, fail: { run: (S) => { S.lastGain = Math.round(S.money * 0.3 * 0.8); S.money -= S.lastGain; }, fx: { happy: -15 }, msg: (S) => `떡락... ${won(S.lastGain)}이 사라졌다.` } },
    { label: "안 한다", ok: { fx: { happy: 2 }, msg: "마음이 편하다." } },
  ]},
  { id: "lotto", pool: "life", weight: 0.25, when: (S) => S.age >= 20, title: "🍀 로또 한 장", text: "편의점에서 거스름돈으로 로또를 샀다.", choices: [
    { label: "번호를 맞춰본다", p: 1 / 8145060, ok: { fx: { money: 200000, happy: 40 }, run: (S) => S.badges.add("🍀 로또 1등"), msg: "로또 1등 당첨!!! 인생 역전!" }, fail: { msg: "역시 꽝이다." } },
  ]},
  { id: "checkup", pool: "life", when: (S) => S.age >= 40, title: "🩺 건강검진", text: "회사에서 건강검진 안내가 왔다.", choices: [
    { label: "꼼꼼히 받는다", p: (S) => clampP(0.95 - (S.age - 40) / 80 + S.health / 500), ok: { fx: { happy: 3 }, msg: "모든 수치가 정상이다." }, fail: { fx: { health: -10, money: -500 }, msg: "초기 질환을 발견해서 치료를 받았다." } },
    { label: "바빠서 미룬다", p: 0.85, ok: { msg: "별일 없이 지나갔다." }, fail: { fx: { health: -25, money: -1500, happy: -10 }, msg: "병을 늦게 발견해 큰 수술을 받았다." } },
  ]},
  { id: "exercise", pool: "life", title: "🏃 운동 결심", text: "거울을 보니 운동이 필요해 보인다.", choices: [
    { label: "헬스장 등록", ok: { fx: { health: 8, looks: 4, money: -60 }, msg: "꾸준히 다녔다. 몸이 가벼워졌다." } },
    { label: "동네 러닝", ok: { fx: { health: 6, happy: 3 }, msg: "호수공원을 달리는 게 일상이 됐다." } },
    { label: "내일부터...", ok: { fx: { health: -3, happy: 2 }, msg: "내일은 오지 않았다." } },
  ]},
  { id: "pet", pool: "life", once: true, when: (S) => S.age >= 22, title: "🐾 반려동물", text: "유기동물 보호소에서 눈이 마주친 아이가 있다.", choices: [
    { label: "강아지를 입양한다 🐶", ok: { fx: { happy: 15, health: 3, money: -100 }, run: (S) => S.badges.add("🐶 댕댕이 보호자"), msg: "가족이 한 명 늘었다." } },
    { label: "고양이를 입양한다 🐱", ok: { fx: { happy: 15, money: -100 }, run: (S) => S.badges.add("🐱 냥이 집사"), msg: "집사 인생이 시작됐다." } },
    { label: "책임질 자신이 없다", ok: { msg: "마음만 보탰다." } },
  ]},
  { id: "reunion", pool: "life", when: (S) => S.age >= 30, title: "🥂 에리카 동문회", text: "오랜만에 대학 동기들이 모인다.", choices: [
    { label: "참석한다", ok: { fx: { social: 10, happy: 6, money: -10 }, msg: "추억 이야기로 밤을 새웠다." } },
    { label: "피곤해서 패스", ok: { fx: { social: -3 }, msg: "단톡방 사진으로 대신했다." } },
  ]},
  { id: "travel", pool: "life", when: (S) => S.money >= 300, title: "✈️ 휴가 계획", text: "오랜만에 긴 휴가가 생겼다.", choices: [
    { label: "해외여행", ok: { fx: { money: -300, happy: 15 }, msg: "인생 사진을 잔뜩 찍었다." } },
    { label: "국내여행", ok: { fx: { money: -80, happy: 8 }, msg: "가성비 최고의 여행이었다." } },
    { label: "집에서 뒹굴기", ok: { fx: { happy: 3, health: 2 }, msg: "최고의 휴식." } },
  ]},
  { id: "parents", pool: "life", once: true, when: (S) => S.age >= 45 && S.age <= 65, title: "👵 부모님의 건강", text: "부모님이 편찮으시다는 연락을 받았다.", choices: [
    { label: "곁에서 간병한다", ok: { fx: { happy: -5, health: -5, money: -500, social: -3 }, msg: "힘들었지만 후회는 없다." } },
    { label: "요양 서비스를 알아본다", ok: { fx: { money: -1500, happy: -3 }, msg: "전문가의 도움을 받았다." } },
  ]},
  { id: "inherit", pool: "life", once: true, weight: 1.5, when: (S) => S.age >= 52 && S.age <= 75, title: "🕯️ 이별", text: "부모님이 세상을 떠나셨다.", choices: [
    { label: "마지막 길을 배웅한다", ok: { run: (S) => inherit(S), fx: { happy: -15 }, msg: (S) => S.inheritMsg } },
  ]},
  { id: "marriagecrisis", pool: "life", when: (S) => S.married && S.happy < 45, weight: 1.2, title: "🌧️ 부부 위기", text: "요즘 배우자와 대화가 없다.", choices: [
    { label: "부부 상담을 받는다", p: 0.65, ok: { fx: { happy: 12, money: -100 }, msg: "다시 웃음을 되찾았다." }, fail: { run: (S) => divorce(S), fx: { happy: -15 }, msg: (S) => `결국 이혼했다. 재산을 나눴다. (${won(S.lastGain)})` } },
    { label: "이혼한다", ok: { run: (S) => divorce(S), fx: { happy: -5 }, msg: (S) => `각자의 길을 가기로 했다. 재산을 나눴다. (${won(S.lastGain)})` } },
  ]},
  { id: "teen", pool: "life", weight: 3, when: (S) => S.children.some((c) => kidAge(S, c) >= 13 && kidAge(S, c) <= 16), title: "🙄 사춘기", text: "아이가 방문을 쾅 닫고 들어갔다.", choices: [
    { label: "차분히 대화한다", p: 0.6, ok: { fx: { happy: 8 }, msg: "아이가 속마음을 털어놨다." }, fail: { fx: { happy: -8 }, msg: "대화가 싸움이 됐다." } },
    { label: "학원을 늘린다", ok: { fx: { money: -800, happy: -5 }, msg: "성적은 올랐지만 사이는 멀어졌다." } },
  ]},
  { id: "kidcollege", pool: "life", weight: 8, when: (S) => S.children.some((c) => kidAge(S, c) >= 19 && kidAge(S, c) <= 20 && !c.uni), title: "📮 자녀의 대학 입시", text: "아이가 대학 합격자 발표를 기다리고 있다.", choices: [
    { label: "같이 결과를 확인한다 (에리카 합격?)", p: 0.3, ok: { run: (S) => kidUni(S, true), fx: { happy: 20 }, msg: (S) => `${S.lastKid.gender}이 한양대 ERICA에 합격했다! 대를 잇는 에리카 가족 🦁` }, fail: { run: (S) => kidUni(S, false), fx: { happy: 10 }, msg: (S) => `${S.lastKid.gender}이 원하던 대학에 합격했다!` } },
  ]},
  { id: "kidwedding", pool: "life", weight: 5, when: (S) => S.children.some((c) => kidAge(S, c) >= 27 && kidAge(S, c) <= 38 && !c.married), title: "💐 자녀의 결혼", text: "아이가 결혼할 사람을 데려왔다.", choices: [
    { label: "결혼 자금 5천만 원 지원", ok: { run: (S) => kidMarry(S), fx: { money: -5000, happy: 15 }, msg: (S) => `${S.lastKid.gender}이 결혼했다. 눈물이 났다.` } },
    { label: "마음으로 축복한다", ok: { run: (S) => kidMarry(S), fx: { happy: 10 }, msg: (S) => `${S.lastKid.gender}이 결혼했다.` } },
  ]},
  { id: "grandkid", pool: "life", weight: 4, when: (S) => S.children.some((c) => c.married) && S.grandkids < 5, title: "👶 손주 소식", text: "결혼한 아이에게서 기쁜 소식이 들려왔다.", choices: [
    { label: "축하한다!", p: 0.7, ok: { run: (S) => { S.grandkids++; S.badges.add("👴 할머니·할아버지"); }, fx: { happy: 20 }, msg: (S) => `손주가 태어났다! (손주 ${S.grandkids}명)` }, fail: { fx: { happy: -2 }, msg: "아직은 아니었다." } },
  ]},
  { id: "accident", pool: "life", weight: 0.12, title: "🚑 교통사고", text: "횡단보도를 건너다 차에 치였다.", choices: [
    { label: "정신을 붙잡는다", p: (S) => clampP(0.75 + S.health / 500), ok: { fx: { health: -30, money: -500, happy: -10 }, msg: "큰 수술 끝에 살아났다." }, fail: { run: (S) => die(S, "교통사고"), msg: "의식을 잃었다..." } },
  ]},
  { id: "scam", pool: "life", weight: 0.5, when: (S) => S.money >= 5000, title: "🤑 솔깃한 투자 제안", text: "지인이 '원금 보장, 월 10% 수익'이라며 투자를 권한다.", choices: [
    { label: "투자한다", p: 0.08, ok: { fx: { money: 3000, happy: 10 }, msg: "운 좋게 수익을 내고 빠져나왔다." }, fail: { run: (S) => { S.lastGain = Math.round(S.money * 0.4); S.money -= S.lastGain; }, fx: { happy: -20, social: -10 }, msg: (S) => `사기였다! ${won(S.lastGain)}을 잃었다.` } },
    { label: "단호히 거절한다", ok: { fx: { smart: 2 }, msg: "현명한 선택이었다." } },
  ]},

  // ======================= 노년 =======================
  { id: "hobby", pool: "old", title: "🎨 새로운 취미", text: "은퇴 후 시간이 많아졌다.", choices: [
    { label: "그림을 배운다", ok: { fx: { happy: 12, smart: 3 }, msg: "구청 전시회에 작품을 걸었다." } },
    { label: "등산을 다닌다", ok: { fx: { health: 8, social: 5 }, msg: "산악회 회장이 되었다." } },
    { label: "TV가 최고다", ok: { fx: { health: -4, happy: 3 }, msg: "드라마를 정주행했다." } },
  ]},
  { id: "farm", pool: "old", once: true, title: "🌾 귀농의 꿈", text: "시골에 작은 텃밭을 가꾸며 살아볼까?", choices: [
    { label: "귀농한다", ok: { fx: { health: 10, happy: 12, money: -3000 }, msg: "직접 기른 상추가 그렇게 맛있다." } },
    { label: "도시가 편하다", ok: { msg: "익숙한 동네에 남았다." } },
  ]},
  { id: "memoir", pool: "old", once: true, title: "📖 자서전", text: "손주들에게 내 인생 이야기를 남기고 싶다.", choices: [
    { label: "자서전을 쓴다", ok: { fx: { happy: 15, smart: 3 }, run: (S) => S.badges.add("📖 자서전 작가"), msg: "한 권의 책이 완성됐다." } },
    { label: "말로 들려준다", ok: { fx: { happy: 8, social: 5 }, msg: "저녁마다 옛날 이야기를 들려줬다." } },
  ]},
  { id: "donate", pool: "old", once: true, when: (S) => S.money >= 30000, title: "🤲 기부", text: "모교 ERICA에 장학금을 기부해달라는 연락이 왔다.", choices: [
    { label: "1억 원을 기부한다", ok: { fx: { money: -10000, happy: 20, social: 15 }, run: (S) => S.badges.add("🤲 모교 장학금 기부"), msg: "후배들을 위한 장학금이 만들어졌다." } },
    { label: "마음만 전한다", ok: { msg: "후배들을 응원했다." } },
  ]},
  { id: "oldhealth", pool: "old", weight: 1.5, when: (S) => S.age >= 70, title: "🏥 무릎이 시리다", text: "요즘 몸 여기저기가 아프다.", choices: [
    { label: "병원 치료를 받는다", ok: { fx: { health: 6, money: -300 }, msg: "한결 나아졌다." } },
    { label: "참고 지낸다", ok: { fx: { health: -8 }, msg: "점점 걷기가 힘들어졌다." } },
  ]},
];

// =====================================================================
// 추가 이벤트 (간단한 형식)
// mk(id, 시기, 제목, 설명, [선택지...], 옵션)
//   선택지 = [라벨, 효과, 결과문장]  또는  [라벨, 성공확률, 성공효과, 성공문장, 실패효과, 실패문장]
// =====================================================================
function mk(id, pool, title, text, choices, opt = {}) {
  return { id, pool, title, text, ...opt, choices: choices.map((c) =>
    typeof c[1] === "number" || typeof c[1] === "function"
      ? { label: c[0], p: c[1], ok: { fx: c[2], msg: c[3] }, fail: { fx: c[4], msg: c[5] } }
      : { label: c[0], ok: { fx: c[1], msg: c[2] } }) };
}
const hasKid = (S, lo, hi) => S.children.some((c) => kidAge(S, c) >= lo && kidAge(S, c) <= hi);
const pName = (S) => (S.partner ? S.partner.name : "연인");

EVENTS.push(
  // ---------- 대학 ----------
  mk("sugang", "univ", "⌨️ 수강신청 전쟁", "9시 59분. 새로고침을 누를 준비를 한다.", [
    ["PC방에서 광클", 0.5, { happy: 5 }, "원하는 과목을 다 잡았다!", { happy: -8, gpa: -0.05 }, "1교시 수업만 남았다..."],
    ["남는 과목을 듣는다", { happy: -2, smart: 2 }, "어쩌다 들은 교양이 인생 강의가 됐다."]]),
  mk("roommate", "univ", "🛏️ 기숙사 룸메이트", "룸메이트가 새벽 3시까지 게임을 한다.", [
    ["정중하게 말한다", 0.6, { happy: 5 }, "이어폰을 써주기로 했다.", { happy: -5, social: -3 }, "어색한 사이가 됐다."],
    ["나도 같이 한다", { social: 6, gpa: -0.1, health: -3 }, "베프가 됐다. 학점은 비밀."],
    ["귀마개를 산다", { money: -1 }, "평화를 돈으로 샀다."]]),
  mk("hakssik", "univ", "🍱 점심시간", "오늘 점심은 뭐 먹지?", [
    ["학식 (5,500원)", { money: -1, health: 2 }, "가성비 최고의 한 끼."],
    ["정문 앞 맛집", { money: -3, happy: 4 }, "동양솥밥 목살솥밥은 진리다."],
    ["굶고 공부", { health: -3, gpa: 0.05 }, "배에서 소리가 났다."]]),
  mk("laptop", "univ", "💻 노트북 고장", "과제 마감 전날 노트북이 꺼져버렸다.", [
    ["새로 산다", { money: -150, happy: 3 }, "새 노트북은 빠르다. 통장은 가볍다."],
    ["도서관 PC로 버틴다", { health: -3, gpa: -0.05 }, "간신히 제출했다."]]),
  mk("officehour", "univ", "🧑‍🏫 교수님 면담", "교수님 연구실 문 앞에 섰다.", [
    ["진로 상담을 한다", { smart: 3, spec: 5 }, "좋은 조언을 들었다."],
    ["성적 정정을 요청한다", 0.3, { gpa: 0.2 }, "채점 실수였다! 학점이 올랐다.", { happy: -4 }, "성적은 그대로다."]]),
  mk("capstone", "univ", "🛠️ 캡스톤디자인", "졸업 작품 마감이 다가온다.", [
    ["밤새 작품을 완성한다", (S) => clampP(0.3 + S.smart / 250), { spec: 25, health: -5 }, "교내 경진대회 수상! 🏆", { spec: 8, health: -5 }, "수상은 못 했지만 포트폴리오가 생겼다."],
    ["적당히 마무리", { spec: 5 }, "무난하게 통과했다."]], { when: (S) => S.univYear >= 2, once: true }),
  mk("toeic", "univ", "📝 토익 준비", "취업하려면 영어 점수가 필요하다.", [
    ["학원 등록", { money: -60, spec: 8, smart: 2 }, "점수가 150점 올랐다."],
    ["독학", 0.5, { spec: 8 }, "독학으로 목표 점수 달성!", { happy: -3 }, "작심삼일이었다."],
    ["나중에 하자", { happy: 3 }, "방학을 즐겼다."]]),
  mk("cert", "univ", "📜 자격증 시험", "전공 관련 자격증 시험 접수가 시작됐다.", [
    ["도전한다", (S) => clampP(0.4 + S.smart / 200), { spec: 12 }, "합격!", { happy: -5 }, "아쉽게 불합격."],
    ["다음 기회에", { happy: 3 }, "쉬어가기로 했다."]]),
  mk("seasonal", "univ", "☀️ 계절학기", "망친 과목을 계절학기로 메울 수 있다.", [
    ["듣는다", { gpa: 0.15, money: -80, happy: -3 }, "학점을 메웠다."],
    ["방학을 즐긴다", { happy: 8 }, "푹 쉬었다."]]),
  mk("summerjob", "univ", "🏖️ 방학 알바", "방학 동안 뭘 할까?", [
    ["물류센터 알바", { money: 250, health: -5 }, "몸은 힘들지만 250만 원을 벌었다."],
    ["카페 알바", { money: 180, social: 4 }, "단골손님들과 친해졌다."],
    ["해외 봉사활동", { money: -200, social: 8, spec: 8, happy: 8 }, "평생 잊지 못할 경험을 했다."]]),
  mk("drink", "univ", "🍻 한대앞 술자리", "동기들이 한대앞 로데오로 모이자고 한다.", [
    ["끝까지 달린다", { social: 8, health: -4, money: -5 }, "추억과 숙취를 얻었다."],
    ["1차만 하고 간다", { social: 3 }, "적당히 즐겼다."],
    ["집에 간다", { gpa: 0.05 }, "과제를 끝냈다."]]),
  mk("allnighter", "univ", "🌙 밤샘 과제", "내일 아침 9시까지 레포트 3개.", [
    ["카페인으로 버틴다", { gpa: 0.1, health: -5 }, "해냈다. 눈이 안 떠진다."],
    ["하나는 포기하고 잔다", { gpa: -0.1, health: 3 }, "잠은 소중하니까."]]),
  mk("sportsday", "univ", "⚽ 학과 체육대회", "과 대항 체육대회가 열렸다.", [
    ["선수로 뛴다", (S) => clampP(0.3 + S.health / 200), { social: 8, happy: 8 }, "우리 과가 우승했다!", { health: -5, social: 4 }, "발목을 접질렸다."],
    ["응원단으로 참여", { social: 5, happy: 3 }, "목이 쉬도록 응원했다."]]),
  mk("hackathon", "univ", "💡 해커톤", "48시간 해커톤 참가자를 모집한다.", [
    ["밤샘 개발", (S) => clampP(0.2 + S.smart / 250 + S.spec / 400), { spec: 20, social: 6, money: 50 }, "우승! 스카우트 제의까지 받았다.", { spec: 6, health: -4 }, "입상은 못 했지만 좋은 경험."],
    ["구경만 한다", { smart: 1 }, "피자만 먹고 왔다."]]),
  mk("senior", "univ", "☕ 선배의 조언", "취업한 선배가 밥을 사준다고 한다.", [
    ["취업 꿀팁을 듣는다", { spec: 4, social: 4 }, "현실적인 조언을 들었다."],
    ["연애 상담을 한다", { happy: 4, social: 2 }, "선배의 연애사가 더 재밌었다."]]),
  mk("volunteer", "univ", "🤝 봉사활동", "지역 아동센터 교육 봉사자를 모집한다.", [
    ["참여한다", { social: 5, happy: 6, spec: 4 }, "아이들 덕분에 많이 웃었다."],
    ["바빠서 패스", { gpa: 0.03 }, "공부에 집중했다."]]),

  // ---------- 군대 ----------
  mk("winter", "military", "🥶 혹한기 훈련", "영하 20도, 텐트에서 일주일을 보내야 한다.", [
    ["이를 악물고 버틴다", { health: 6, happy: -6 }, "인간의 한계를 경험했다."],
    ["전우들과 서로 챙긴다", { social: 6, happy: -3 }, "전우애가 깊어졌다."]]),
  mk("sergeant", "military", "😠 선임의 갈굼", "선임이 사사건건 트집을 잡는다.", [
    ["참는다", { happy: -6 }, "시간이 약이다."],
    ["마음의 편지를 쓴다", 0.5, { happy: 6 }, "부대 분위기가 바뀌었다.", { happy: -10, social: -5 }, "오히려 더 힘들어졌다."]]),
  mk("milfree", "military", "📚 개인정비 시간", "자유 시간이 생겼다.", [
    ["독서", { smart: 4 }, "책 20권을 읽었다."],
    ["자격증 공부", { spec: 6 }, "자격증을 땄다."],
    ["운동", { health: 5, looks: 2 }, "몸짱이 되어간다."]]),
  mk("milburger", "military", "🍔 군대리아 데이", "오늘 점심은 전설의 군대리아다.", [
    ["맛있게 먹는다", { happy: 4 }, "의외로 맛있다."],
    ["PX 냉동식품", { money: -2, happy: 6 }, "냉동 만두는 사랑이다."]]),
  mk("shooting", "military", "🎯 사격 훈련", "사격 만발이면 포상휴가다.", [
    ["숨을 참고 집중", 0.35, { happy: 12 }, "20발 만발! 포상휴가 획득! 🎉", { happy: -2 }, "17발. 아깝다."]]),
  mk("milletter", "military", "💌 손편지", (S) => `${pName(S)}에게서 편지가 왔다.`, [
    ["정성껏 답장을 쓴다", { happy: 10 }, "편지 한 통에 일주일이 버텨진다."]], { when: (S) => !!S.partner }),
  mk("milreturn", "military", "😢 휴가 복귀", "휴가가 끝났다. 부대로 돌아가는 버스 안.", [
    ["씩씩하게 복귀", { happy: -4, health: 2 }, "다음 휴가까지 D-60."],
    ["창밖을 보며 운다", { happy: -6 }, "누구나 그런 날이 있다."]]),

  // ---------- 대학원 ----------
  mk("labmeeting", "grad", "📊 랩미팅", "이번 주 랩미팅 발표 차례다.", [
    ["열심히 준비한다", { spec: 6, health: -2 }, "교수님께 칭찬받았다."],
    ["대충 넘긴다", 0.5, { happy: 3 }, "무사히 넘어갔다.", { happy: -8 }, "질문 폭격에 탈탈 털렸다."]]),
  mk("receipts", "grad", "🧾 연구비 정산", "연구비 영수증 200장이 쌓였다.", [
    ["밤새 정리한다", { happy: -5 }, "이게 연구인가 회계인가."],
    ["행정실에 도움을 청한다", (S) => clampP(0.3 + S.social / 200), { social: 4 }, "친절한 선생님 덕분에 살았다.", { happy: -6 }, "결국 혼자 했다."]]),
  mk("friendjob", "grad", "📱 동기의 취업 소식", "학부 동기가 대기업에 붙었다고 한다.", [
    ["진심으로 축하한다", { happy: -2, social: 4 }, "나는 언제 졸업하지..."],
    ["자극받아 연구에 몰두", { spec: 6, health: -3 }, "실험 데이터가 쌓였다."]]),
  mk("profaway", "grad", "✈️ 교수님 해외 출장", "교수님이 2주간 해외 출장을 가셨다.", [
    ["이때다! 쉰다", { happy: 10 }, "오랜만에 숨통이 트였다."],
    ["논문 진도를 뺀다", { spec: 8 }, "초고를 완성했다."]]),
  mk("industrymeet", "grad", "🏭 산학과제 기업 미팅", "학연산 클러스터 입주 기업과 과제 회의가 잡혔다.", [
    ["발표를 맡는다", (S) => clampP(0.4 + S.social / 200), { spec: 10, social: 10 }, "기업 담당자가 졸업하면 오라고 했다.", { happy: -5 }, "질문에 제대로 답하지 못했다."],
    ["자료만 준비한다", { spec: 3 }, "선배가 발표했다."]]),

  // ---------- 직장 ----------
  mk("onboarding", "work", "🎒 신입 연수", "입사 첫 주, 신입 연수가 시작됐다.", [
    ["열정적으로 참여", { social: 8, spec: 3 }, "동기들과 단톡방이 생겼다."],
    ["조용히 묻어간다", { happy: 2 }, "무난하게 수료했다."]], { when: (S) => S.job && S.job.years === 0 }),
  mk("lunchwork", "work", "🍜 점심 메뉴", "팀장님이 점심 뭐 먹을지 물어본다.", [
    ["팀원들과 함께", { social: 3 }, "회사 생활의 낙."],
    ["혼밥하며 휴식", { happy: 3 }, "1시간의 자유."],
    ["샐러드로 다이어트", { health: 2, looks: 1, happy: -1 }, "건강해지는 느낌."]]),
  mk("biztrip", "work", "🧳 지방 출장", "갑자기 2박 3일 출장이 잡혔다.", [
    ["일에 집중", { spec: 5, health: -3 }, "출장 성과를 인정받았다."],
    ["출장지 맛집 탐방", { happy: 6, money: -10 }, "출장의 진짜 목적."]]),
  { id: "review", pool: "work", title: "📋 연말 평가", text: "올해 성과를 평가받는 시간이다.", choices: [
    { label: "성과를 적극 어필한다", p: (S) => clampP(0.4 + S.social / 250 + S.spec / 400), ok: { run: (S) => { S.lastGain = Math.round(S.job.salary * 0.15); S.money += S.lastGain; }, fx: { happy: 8 }, msg: (S) => `S등급! 성과급 ${won(S.lastGain)}을 받았다.` }, fail: { fx: { happy: -5 }, msg: "B등급. 무난하다." } },
    { label: "묵묵히 기다린다", ok: { run: (S) => { S.lastGain = Math.round(S.job.salary * 0.05); S.money += S.lastGain; }, msg: (S) => `A등급. 성과급 ${won(S.lastGain)}.` } },
  ]},
  mk("coworkerquit", "work", "👋 동기의 퇴사", "제일 친한 입사 동기가 회사를 그만둔다.", [
    ["나도 이직 준비를 한다", { spec: 4, happy: -2 }, "이력서를 업데이트했다."],
    ["송별회를 열어준다", { social: 4, money: -5 }, "좋은 인연은 계속된다."]]),
  mk("workclub", "work", "🏸 사내 동호회", "배드민턴 동호회에서 회원을 모집한다.", [
    ["가입한다", { social: 8, health: 3 }, "다른 부서 사람들과 친해졌다."],
    ["퇴근이 최고다", { happy: 3 }, "칼퇴 사수."]]),
  mk("wfh", "work", "🏠 재택근무 주간", "이번 주는 재택근무다.", [
    ["집중 모드", { spec: 4 }, "업무 효율이 최고다."],
    ["침대와 한 몸", { happy: 5, spec: -2 }, "카메라는 꺼두었다."]]),
  mk("workshop", "work", "🏕️ 팀 워크숍", "워크숍 장기자랑에 나갈 사람을 찾는다.", [
    ["손을 든다", 0.4, { social: 12, happy: 8 }, "회사 스타가 되었다! 🌟", { happy: -6 }, "분위기가 싸해졌다..."],
    ["조용히 박수만", { social: 2 }, "무난하게 넘어갔다."]]),
  mk("mentor", "work", "🧑‍🏫 신입 사수", "신입 사원의 사수가 되었다.", [
    ["친절히 가르친다", { social: 6, happy: -2 }, "든든한 후배가 생겼다."],
    ["알아서 배우라고 한다", { happy: 2, social: -3 }, "후배 단톡방에서 내 얘기가 나온다."]], { when: (S) => S.job && S.job.rank >= 1 }),
  mk("certwork", "work", "📜 자격증 지원", "회사가 자격증 응시료를 지원해준다.", [
    ["주말에 공부한다", 0.55, { spec: 10, smart: 3 }, "합격! 자격수당이 붙었다.", { happy: -4 }, "주말만 날렸다."],
    ["쉬는 게 우선", { happy: 3 }, "주말은 소중하다."]]),
  { id: "salaryneg", pool: "work", title: "🤝 연봉 협상", text: "연봉 협상 시즌이다.", choices: [
    { label: "인상을 강하게 요구한다", p: (S) => clampP(0.3 + S.spec / 250 + S.social / 400), ok: { run: (S) => { S.job.salary = Math.round(S.job.salary * 1.08); }, fx: { happy: 8 }, msg: (S) => `연봉이 8% 올랐다! (${won(S.job.salary)})` }, fail: { fx: { happy: -6 }, msg: "동결이다..." } },
    { label: "회사 제안대로 사인", ok: { fx: { social: 2 }, msg: "평화롭게 마무리." } },
  ]},
  mk("replyall", "work", "📧 전체 회신 실수", "팀장 험담을 전 직원에게 보내버렸다!", [
    ["솔직하게 사과한다", 0.6, { social: 2 }, "다들 웃어넘겨 줬다.", { social: -8, happy: -8 }, "한동안 투명인간이 됐다."],
    ["모른 척한다", 0.3, {}, "아무도 안 읽은 것 같다.", { social: -10 }, "이미 다 읽었다..."]]),
  mk("client", "work", "😤 거래처 갑질", "거래처 담당자가 무리한 요구를 한다.", [
    ["참고 응대한다", { happy: -6, social: 3 }, "계약은 지켰다."],
    ["단호하게 선을 긋는다", 0.5, { spec: 5, happy: 4 }, "오히려 존중받게 됐다.", { social: -6 }, "윗선에서 한소리 들었다."]]),
  mk("weekendwork", "work", "📅 주말 출근", "금요일 오후 6시, 주말에 나와달라는 메시지가 왔다.", [
    ["나간다", { money: 30, happy: -5, health: -2 }, "주말이 사라졌다."],
    ["선약이 있다고 한다", 0.7, { happy: 5 }, "주말을 지켰다.", { social: -5 }, "월요일이 무섭다."]]),
  { id: "officeromance", pool: "work", when: (S) => !S.partner && S.age <= 50, title: "💘 사내 연애", text: "옆 부서 사람과 자꾸 눈이 마주친다.", choices: [
    { label: "커피 한잔 하자고 한다", p: (S) => clampP(0.25 + S.looks / 250 + S.social / 300), ok: { fx: { happy: 15 }, run: (S) => setPartner(S), msg: (S) => `${j(S.partner.name, "과", "와")} 비밀 연애를 시작했다! 🤫` }, fail: { fx: { happy: -6 }, msg: "업무 얘기만 하고 끝났다." } },
    { label: "회사에선 일만 한다", ok: { fx: { spec: 2 }, msg: "프로답게 선을 지켰다." } },
  ]},

  // ---------- 일상 ----------
  mk("flu", "life", "🤧 독감", "온몸이 쑤시고 열이 난다.", [
    ["병원에 간다", { money: -3, health: 2 }, "푹 쉬고 나았다."],
    ["참고 버틴다", 0.6, {}, "저절로 나았다.", { health: -6 }, "일주일을 앓아누웠다."]]),
  mk("moving", "life", "📦 이사", "전세 계약이 끝나서 이사를 해야 한다.", [
    ["역세권으로 간다", { money: -200, happy: 5 }, "출퇴근이 편해졌다."],
    ["저렴한 곳으로 간다", { money: 100, happy: -3 }, "돈을 아꼈다."]], { when: (S) => !S.house && S.age >= 25 }),
  mk("friendwedding", "life", "💌 친구 결혼식", "친구에게서 청첩장이 왔다.", [
    ["축의금 10만 원", { money: -10, social: 4 }, "친구가 고마워했다."],
    ["축의금 5만 원", { money: -5, social: 1 }, "밥값은 했다."],
    ["못 간다고 한다", { social: -4 }, "조금 서운해하는 눈치다."]], { when: (S) => S.age >= 26 && S.age <= 45 }),
  mk("holiday", "life", "🧧 명절", (S) => `친척들이 모였다. "${S.married ? "애는 언제 낳니?" : S.partner ? "결혼은 언제 하니?" : S.job ? "연애는 하니?" : "취업은 했니?"}"`, [
    ["웃으며 넘긴다", { happy: -2, social: 2 }, "명절 생존 성공."],
    ["용돈을 드린다", { money: -30, happy: 4 }, "어른이 된 기분이다."],
    ["여행으로 도피한다", { money: -50, happy: 6, social: -2 }, "잔소리 대신 바다를 봤다."]]),
  mk("diet", "life", "🥗 다이어트", "여름이 다가온다.", [
    ["식단 관리 시작", 0.5, { looks: 6, health: 4 }, "5kg 감량 성공!", { happy: -4 }, "치킨 앞에서 무너졌다."],
    ["먹고 싶은 거 먹는다", { happy: 4, health: -2 }, "행복은 위장에서 온다."]]),
  mk("shopping", "life", "🛍️ 충동구매", "장바구니에 담아둔 물건이 세일 중이다.", [
    ["지른다", { money: -50, happy: 6 }, "택배 기다리는 맛."],
    ["참는다", { happy: -1, money: 0 }, "통장이 고마워한다."]]),
  mk("newhobby", "life", "🎹 새 취미", "퇴근 후 뭔가 새로운 걸 해보고 싶다.", [
    ["악기를 배운다", { happy: 6, smart: 2, money: -30 }, "기타 코드를 익혔다."],
    ["독서 모임", { smart: 4, social: 3 }, "새 친구들이 생겼다."],
    ["게임", { happy: 5, health: -1 }, "랭크가 올랐다."]]),
  mk("blood", "life", "🩸 헌혈의 집", "길에서 헌혈 캠페인을 하고 있다.", [
    ["헌혈한다", { happy: 4, health: -1, social: 1 }, "누군가에게 도움이 되었다."],
    ["다음에", {}, "그냥 지나쳤다."]]),
  mk("ericafood", "life", "🍚 에리카 맛집 투어", "오랜만에 학교 근처에 왔다.", [
    ["정문 앞 쌀국수", { happy: 5, money: -2, social: 2 }, "그 맛 그대로다."],
    ["한대앞역 고깃집", { happy: 6, money: -5, health: -1 }, "삼겹살은 언제나 옳다."]], { when: (S) => S.phase !== "univ" }),
  mk("wallet", "life", "👛 지갑 분실", "지갑이 사라졌다!", [
    ["경찰서에 신고한다", 0.4, { happy: 5 }, "누군가 찾아서 맡겨줬다! 세상은 아직 따뜻하다.", { money: -20, happy: -5 }, "결국 못 찾았다."]]),
  { id: "car", pool: "life", when: (S) => !S.car && S.age >= 25 && S.money >= 2000, title: "🚙 첫 차", text: "차가 있으면 편할 것 같다.", choices: [
    { label: "중고차 (1,500만)", ok: { run: (S) => { S.car = true; }, fx: { money: -1500, happy: 6 }, msg: "첫 차가 생겼다. 드라이브 가자!" } },
    { label: "새 차 (4,000만)", ok: { run: (S) => { S.car = true; }, fx: { money: -4000, happy: 10, looks: 2 }, msg: "새 차 냄새가 좋다." } },
    { label: "대중교통이 최고", ok: { fx: { health: 1 }, msg: "4호선과 함께하는 삶." } },
  ]},
  mk("license", "life", "🚗 운전면허", "운전면허를 따볼까?", [
    ["도전한다", 0.7, { happy: 5, spec: 2 }, "한 번에 합격!", { money: -10, happy: -3 }, "도로주행에서 떨어졌다."]], { once: true, when: (S) => S.age >= 19 }),
  mk("parentsbday", "life", "🎁 부모님 생신", "부모님 생신이 다가온다.", [
    ["선물을 준비한다", { money: -30, happy: 5 }, "부모님이 활짝 웃으셨다."],
    ["가족 외식", { money: -15, happy: 4, social: 1 }, "오랜만에 온 가족이 모였다."]], { when: (S) => S.age <= 60 }),
  mk("petsick", "life", "🐾 반려동물이 아프다", "우리 집 막내가 밥을 안 먹는다.", [
    ["바로 병원에 간다", { money: -100, happy: -2 }, "다행히 금방 나았다."],
    ["며칠 지켜본다", 0.6, {}, "다시 밥을 먹기 시작했다.", { money: -300, happy: -8 }, "큰 수술을 받았다."]], { when: (S) => S.badges.has("🐶 댕댕이 보호자") || S.badges.has("🐱 냥이 집사") }),
  mk("familytrip", "life", "🚗 가족 여행", "아이들 방학이다.", [
    ["캠핑을 간다", { happy: 8, money: -50, health: 2 }, "별을 보며 고기를 구웠다."],
    ["해외여행", { happy: 12, money: -500 }, "아이들이 평생 기억할 여행."],
    ["집에서 쉰다", { happy: -2 }, "아이들이 실망한 눈치다."]], { when: (S) => hasKid(S, 4, 16) }),
  mk("recital", "life", "🎭 아이 학예회", "아이가 학예회에서 주인공을 맡았다.", [
    ["반차 쓰고 간다", { happy: 8, social: -1 }, "아이가 무대에서 나를 찾았다."],
    ["영상으로 본다", { happy: -3 }, "다음엔 꼭 가야지."]], { when: (S) => hasKid(S, 5, 12) }),
  mk("academy", "life", "📚 학원비 고민", "아이 친구들은 학원을 3개씩 다닌다고 한다.", [
    ["학원 3개 보낸다", { money: -600, happy: -2 }, "허리가 휜다."],
    ["스스로 공부하게 한다", { happy: 2 }, "아이를 믿어보기로 했다."]], { when: (S) => hasKid(S, 8, 18) }),
  mk("anniversary", "life", "💐 결혼기념일", (S) => `오늘은 ${j(pName(S), "과", "와")}의 결혼기념일이다.`, [
    ["레스토랑을 예약한다", { money: -30, happy: 8 }, "다시 연애하는 기분."],
    ["깜빡했다", 0.3, {}, "배우자도 깜빡했다. 휴.", { happy: -10 }, "한 달 동안 냉전이었다."]], { when: (S) => S.married }),
  mk("secondhand", "life", "📦 중고거래", "안 쓰는 물건이 집에 가득하다.", [
    ["팔아치운다", { money: 20, happy: 2 }, "집도 넓어지고 용돈도 생겼다."],
    ["득템하러 간다", { money: -10, happy: 4 }, "반값에 새것 같은 물건을 샀다."]]),
  mk("concert", "life", "🎤 콘서트 티켓팅", "좋아하는 가수 콘서트 티켓 오픈!", [
    ["광클한다", 0.3, { happy: 12, money: -15 }, "성공! 무대가 눈앞이다.", { happy: -4 }, "0.1초 만에 매진됐다."]], { when: (S) => S.age <= 60 }),
  mk("newphone", "life", "📱 스마트폰 교체", "휴대폰 배터리가 반나절도 못 간다.", [
    ["최신폰으로 바꾼다", { money: -150, happy: 5 }, "카메라가 좋아졌다."],
    ["배터리만 교체", { money: -10 }, "알뜰하게 해결했다."]]),
  mk("housewarming", "life", "🏡 친구 집들이", "친구가 집들이에 초대했다.", [
    ["휴지 들고 간다", { money: -3, social: 5 }, "부러움 반 축하 반."],
    ["바빠서 못 간다", { social: -2 }, "다음에 꼭 가겠다고 했다."]], { when: (S) => S.age >= 27 }),
  mk("strayCat", "life", "🐈 동네 고양이", "퇴근길에 길고양이가 따라온다.", [
    ["간식을 준다", { happy: 4, money: -1 }, "매일 같은 자리에서 기다린다."],
    ["사진만 찍는다", { happy: 2 }, "귀여움을 저장했다."]]),
  mk("insomnia", "life", "😪 불면증", "요즘 통 잠을 못 잔다.", [
    ["운동으로 극복", { health: 3, happy: 2 }, "몸이 피곤하니 잠이 온다."],
    ["병원 상담", { money: -10, health: 2 }, "생활 습관을 바꿨다."],
    ["그냥 버틴다", { health: -4, happy: -3 }, "다크서클이 짙어졌다."]], { when: (S) => S.age >= 28 }),

  // ---------- 노년 ----------
  mk("pocketmoney", "old", "💵 손주 용돈", "손주들이 세배를 하러 왔다.", [
    ["5만 원씩", { money: -10, happy: 6 }, "손주들이 꾸벅 인사했다."],
    ["50만 원씩", { money: -100, happy: 10, social: 2 }, "최고의 할머니·할아버지 등극!"]], { when: (S) => S.grandkids > 0 }),
  mk("seniorcenter", "old", "🏠 경로당", "동네 경로당에 친구들이 모였다.", [
    ["장기 한 판", 0.5, { happy: 6 }, "이겼다! 오늘 저녁은 내가 쏜다.", { happy: -2 }, "졌다. 복수를 다짐했다."],
    ["노래교실", { happy: 6, health: 2 }, "트로트 한 곡 뽑았다."]]),
  mk("obituary", "old", "🕯️ 친구의 부고", "오랜 친구가 세상을 떠났다는 연락을 받았다.", [
    ["조문을 간다", { happy: -6, social: 2 }, "옛 추억이 떠올랐다."]], { when: (S) => S.age >= 65 }),
  mk("learnphone", "old", "📱 스마트폰 배우기", "영상통화를 해보고 싶다.", [
    ["손주에게 배운다", { smart: 3, happy: 4 }, "이모티콘까지 마스터했다."],
    ["복지관 강좌", { smart: 3, social: 3 }, "동기들과 단톡방도 만들었다."]]),
  mk("cruise", "old", "🚢 크루즈 여행", "평생 꿈이던 크루즈 여행 광고를 봤다.", [
    ["떠난다", { money: -800, happy: 15 }, "지중해의 노을을 봤다."],
    ["아껴 둔다", { money: 0 }, "다음에 가자."]], { when: (S) => S.money >= 3000 }),
  mk("garden", "old", "🌱 텃밭 가꾸기", "베란다에 작은 텃밭을 만들었다.", [
    ["정성껏 가꾼다", { health: 4, happy: 4 }, "방울토마토가 열렸다."]]),
  mk("rewedding", "old", "💒 리마인드 웨딩", (S) => `${j(pName(S), "과", "와")} 함께한 세월을 기념하고 싶다.`, [
    ["다시 식을 올린다", { money: -300, happy: 15 }, "자녀들 앞에서 다시 서약했다."],
    ["사진만 찍는다", { money: -30, happy: 6 }, "액자에 걸었다."]], { when: (S) => S.married, once: true }),
  mk("walkold", "old", "🚶 아침 산책", "호수공원 산책이 하루의 시작이다.", [
    ["한 바퀴 더 걷는다", { health: 4, happy: 3 }, "다리가 튼튼해졌다."],
    ["벤치에서 쉰다", { happy: 3 }, "햇살이 좋다."]]),
);

// 대학 이벤트가 나올 수 있는 시기 (0 = 1학기, 1 = 여름방학, 2 = 2학기, 3 = 겨울방학)
const SLOT_RULES = {
  midterm: [0, 2], team: [0, 2], festival: [2], mt: [0], club: [0], shuttle: [0, 2], council: [2], scholar: [0, 2],
  sugang: [0, 2], roommate: [0, 2], hakssik: [0, 2], officehour: [0, 2], capstone: [2], drink: [0, 2],
  allnighter: [0, 2], sportsday: [0, 2], toeic: [1, 3], cert: [1, 3], seasonal: [1, 3], summerjob: [1], hackathon: [1, 3], volunteer: [1, 3],
  exchange: [0, 2], intern: [1, 3], lab: [0, 2], double: [0, 2], parttime: [0, 1, 2, 3], contest: [1, 3],
};
EVENTS.forEach((e) => { if (SLOT_RULES[e.id]) e.slots = SLOT_RULES[e.id]; });

// =====================================================================
// 나이대별 이벤트 — 나이가 들수록 질문의 내용이 바뀌어요
// =====================================================================
const ageIn = (lo, hi) => (S) => S.age >= lo && S.age <= hi;
const and = (...fs) => (S) => fs.every((f) => f(S));

EVENTS.push(
  // ---------- 20대 ----------
  mk("jachwi", "life", "🔑 첫 자취", "독립해서 혼자 살아볼까?", [
    ["원룸을 계약한다", { money: -300, happy: 8 }, "나만의 공간이 생겼다. 라면이 이렇게 맛있을 줄이야."],
    ["본가에서 버틴다", { money: 100, happy: -3 }, "엄마 밥이 최고다. 통금은 덤."]], { once: true, when: ageIn(20, 32) }),
  mk("firstpay", "work", "💵 첫 월급", "통장에 첫 월급이 찍혔다!", [
    ["부모님 선물", { money: -50, happy: 10, social: 2 }, "부모님이 눈시울을 붉히셨다."],
    ["적금 통장 개설", { money: 50, smart: 2 }, "티끌 모아 태산의 시작."],
    ["FLEX 해버렸지 뭐야", { money: -150, happy: 12 }, "통장이 다시 가벼워졌다."]], { once: true, when: (S) => S.job && S.job.years === 0 }),
  mk("solotrip", "life", "🎒 나 홀로 여행", "훌쩍 떠나고 싶다.", [
    ["유럽 배낭여행", { money: -400, happy: 14, smart: 3 }, "에펠탑 아래서 인생 사진을 찍었다."],
    ["제주 한 달 살기", { money: -200, happy: 10, health: 3 }, "올레길을 다 걸었다."],
    ["다음에 가자", { money: 0, happy: -2 }, "현실에 충실했다."]], { when: ageIn(20, 33) }),
  mk("workingholiday", "life", "🦘 워킹홀리데이", "1년 동안 해외에서 일하며 살아볼 수 있는 마지막 기회다.", [
    ["호주로 떠난다", { money: 300, happy: 12, spec: 6, social: 6 }, "농장에서 일하며 영어가 늘었다."],
    ["한국에서 준비한다", { spec: 3 }, "아쉽지만 현실을 택했다."]], { once: true, when: (S) => S.age >= 21 && S.age <= 30 && S.phase !== "military" }),
  { id: "datingapp", pool: "life", when: (S) => !S.partner && S.age >= 20 && S.age <= 40, title: "📲 소개팅 앱", text: "친구들이 요즘은 다 앱으로 만난다고 한다.", choices: [
    { label: "프로필을 올린다", p: (S) => clampP(0.15 + S.looks / 250), ok: { fx: { happy: 12 }, run: (S) => setPartner(S), msg: (S) => `매칭된 ${j(S.partner.name, "과", "와")} 연애를 시작했다! 📱💕` }, fail: { fx: { happy: -5 }, msg: "좋아요 0개... 앱을 지웠다." } },
    { label: "자연스러운 만남을 기다린다", ok: { fx: { happy: 2 }, msg: "인연은 언젠가 온다." } },
  ]},
  mk("club20", "life", "🎶 불금", "금요일 밤, 친구들이 홍대로 가자고 한다.", [
    ["밤새 논다", { happy: 8, health: -4, money: -10, social: 4 }, "첫차를 타고 집에 왔다."],
    ["집에서 쉰다", { health: 2 }, "개운한 토요일 아침."]], { when: ageIn(20, 29) }),

  // ---------- 30대 ----------
  mk("weddinghall", "life", "💒 웨딩홀 투어", (S) => `${j(pName(S), "과", "와")} 결혼 이야기가 오가며 웨딩홀을 보러 다닌다.`, [
    ["스몰웨딩으로", { happy: 5, money: 0 }, "가까운 사람들만 모이기로 했다."],
    ["호텔 웨딩 로망", { happy: 6, money: -100 }, "계약금을 걸었다."]], { once: true, when: (S) => S.partner && !S.married && S.partner.years >= 1 && S.age >= 26 }),
  { id: "cheongyak", pool: "life", when: (S) => !S.house && S.age >= 28 && S.age <= 55 && S.money >= 3000, title: "🎟️ 아파트 청약", text: "새 아파트 청약 공고가 떴다. 분양가 4억.", choices: [
    { label: "넣어본다", p: (S) => clampP(0.05 + S.children.length * 0.04 + (S.married ? 0.03 : 0)), ok: { run: (S) => { S.money -= 40000; S.house = { value: 52000, bought: S.age }; S.badges.add("🏠 내 집 마련"); S.badges.add("🎟️ 청약 당첨"); }, fx: { happy: 25 }, msg: "청약 당첨!!! 시세보다 싸게 내 집이 생겼다! 🎉" }, fail: { fx: { happy: -3 }, msg: "경쟁률 300:1. 역시 어렵다." } },
    { label: "포기한다", ok: { msg: "다음 기회를 노린다." } },
  ]},
  mk("parentalleave", "work", "🍼 육아휴직", "아이가 태어났다. 육아휴직을 쓸 수 있다.", [
    ["1년 쓴다", { happy: 12, money: -800, spec: -3 }, "아이의 첫 1년을 함께했다."],
    ["복직을 우선한다", { happy: -5, spec: 3 }, "주말에만 아이를 본다."]], { when: (S) => hasKid(S, 0, 1), weight: 6 }),   // 아이가 태어난 해에 놓치지 않게
  mk("firststeps", "life", "👣 아이의 첫걸음", "아이가 혼자서 한 발짝을 뗐다!", [
    ["영상으로 남긴다", { happy: 12 }, "가족 단톡방이 난리가 났다."],
    ["박수를 쳐준다", { happy: 10, social: 1 }, "아이가 활짝 웃었다."]], { when: (S) => hasKid(S, 1, 1) }),
  mk("daycare", "life", "🧸 어린이집", "어린이집 입소 대기 순번이 다가온다.", [
    ["국공립을 기다린다", 0.4, { happy: 6 }, "국공립 어린이집에 들어갔다!", { money: -200, happy: -3 }, "결국 사립 어린이집에 보냈다."],
    ["조부모님께 부탁", { social: -2, happy: 3 }, "할머니 사랑을 듬뿍 받는다."]], { when: (S) => hasKid(S, 2, 4) }),
  mk("careerdoubt", "work", "🤔 이대로 괜찮을까", "같은 일을 몇 년째 반복하고 있다.", [
    ["새로운 공부를 시작한다", { spec: 6, smart: 3, happy: -2 }, "퇴근 후 온라인 강의를 듣는다."],
    ["지금도 충분하다", { happy: 3 }, "안정도 소중하다."]], { when: ageIn(30, 45) }),
  mk("bodyprofile", "life", "🏋️ 바디프로필", "서른이 넘기 전에 바디프로필을 찍어볼까?", [
    ["3개월 도전", 0.4, { looks: 10, health: 6, happy: 8 }, "인생 사진을 건졌다! 💪", { happy: -4, money: -50 }, "닭가슴살에 지쳐 포기했다."],
    ["치킨이 좋다", { happy: 4 }, "행복한 돼지가 되기로 했다."]], { once: true, when: ageIn(27, 36) }),

  // ---------- 40대 ----------
  { id: "midlife", pool: "life", once: true, when: ageIn(40, 50), title: "🌀 중년의 위기", text: "거울 속 내가 낯설다. 뭔가 바꾸고 싶다.", choices: [
    { label: "마라톤에 도전한다", p: (S) => clampP(0.3 + S.health / 150), ok: { fx: { health: 8, happy: 12 }, run: (S) => S.badges.add("🏃 마라톤 완주"), msg: "풀코스 완주! 나 아직 살아있다." }, fail: { fx: { health: -3, happy: -3 }, msg: "30km에서 쥐가 났다." } },
    { label: "스포츠카를 산다", show: (S) => S.money >= 8000, ok: { fx: { money: -6000, happy: 10, looks: 3 }, msg: "배우자의 눈빛이 차갑다." } },
    { label: "그냥 지나간다", ok: { fx: { happy: -3 }, msg: "다들 이렇게 사는 거겠지." } },
  ]},
  mk("golf", "life", "⛳ 골프 입문", "거래처와 동료들이 다 골프를 친다.", [
    ["레슨을 등록한다", { money: -200, social: 8, health: 2 }, "첫 라운딩에서 공을 12개 잃어버렸다."],
    ["관심 없다", { happy: 2 }, "주말엔 등산이 최고다."]], { once: true, when: ageIn(38, 55) }),
  { id: "pensionplan", pool: "life", once: true, when: ageIn(40, 55), title: "📈 노후 준비", text: "은퇴 후가 걱정되기 시작했다.", choices: [
    { label: "연금저축에 가입한다", ok: { run: (S) => { S.money -= 500; S.extraPension = (S.extraPension || 0) + 600; }, fx: { smart: 2, happy: 3 }, msg: "매달 조금씩 노후를 준비한다. (은퇴 후 연금 +600만원/년)" } },
    { label: "아직 이르다", ok: { fx: { happy: 2 }, msg: "오늘을 즐기기로 했다." } },
  ]},
  mk("parents70", "life", "🎂 부모님 칠순", "부모님 칠순 잔치를 준비한다.", [
    ["가족 여행을 보내드린다", { money: -300, happy: 10 }, "부모님이 무척 좋아하셨다."],
    ["식사 대접", { money: -80, happy: 6, social: 2 }, "온 가족이 오랜만에 모였다."]], { once: true, when: ageIn(40, 52) }),
  mk("healthwarn", "life", "⚠️ 건강 적신호", "건강검진에서 콜레스테롤 수치가 높게 나왔다.", [
    ["술·담배를 끊는다", 0.5, { health: 10, happy: 2 }, "몸이 확실히 가벼워졌다.", { health: -2, happy: -4 }, "작심삼일이었다."],
    ["괜찮겠지", { health: -6 }, "몸이 신호를 보내고 있다."]], { when: ageIn(40, 65) }),
  mk("suneung", "life", "✏️ 수험생 부모", "아이가 고3이 되었다.", [
    ["전폭적으로 뒷바라지", { money: -500, happy: -3, health: -2 }, "1년 내내 비상 체제였다."],
    ["믿고 맡긴다", { happy: 2 }, "아이가 스스로 계획을 세웠다."]], { when: (S) => hasKid(S, 18, 18) }),
  mk("glasses", "life", "👓 돋보기", "핸드폰 글씨가 잘 안 보인다.", [
    ["돋보기를 맞춘다", { happy: -2, smart: 1 }, "세상이 다시 선명해졌다."],
    ["팔을 쭉 뻗어 본다", { health: -1 }, "아직은 버틸 만하다."]], { once: true, when: ageIn(44, 55) }),

  // ---------- 50대 ----------
  mk("emptynest", "life", "🏡 빈 둥지", "아이들이 모두 독립했다. 집이 조용하다.", [
    ["부부 여행을 떠난다", { happy: 10, money: -300 }, "신혼 때로 돌아간 기분이다."],
    ["새 취미를 찾는다", { happy: 6, smart: 2 }, "도자기 공방에 다니기 시작했다."]], { once: true, when: (S) => S.children.length > 0 && S.children.every((c) => kidAge(S, c) >= 21) && S.age <= 70 }),
  mk("menopause", "life", "🌡️ 갱년기", "이유 없이 덥고, 마음이 오락가락한다.", [
    ["운동과 상담을 병행한다", { health: 4, happy: 3, money: -50 }, "조금씩 나아지고 있다."],
    ["참고 지낸다", { happy: -6 }, "가족들이 눈치를 본다."]], { once: true, when: ageIn(48, 58) }),
  mk("prepretire", "work", "📦 퇴직 준비", "정년이 몇 년 남지 않았다.", [
    ["자격증을 딴다", { spec: 8, smart: 2 }, "인생 2막을 준비한다."],
    ["재테크를 공부한다", { smart: 4, money: 100 }, "퇴직금 굴릴 계획을 세웠다."]], { when: ageIn(54, 59) }),
  mk("alumnihead", "life", "🎖️ 동문회장 제안", "에리카 동문회장을 맡아달라는 연락이 왔다.", [
    ["맡는다", { social: 15, happy: 6, money: -200 }, "후배들을 위한 장학 사업을 시작했다."],
    ["사양한다", { happy: 2 }, "평회원으로 남았다."]], { once: true, when: (S) => S.age >= 50 && S.social >= 55 }),

  // ---------- 60대 이후 ----------
  mk("seniorjob", "old", "👷 시니어 일자리", "아직 일할 수 있다는 걸 보여주고 싶다.", [
    ["숲 해설가", { money: 150, happy: 8, health: 3 }, "아이들에게 나무 이야기를 들려준다."],
    ["아파트 관리 일", { money: 300, health: -2, social: 3 }, "동네 사람들과 친해졌다."],
    ["푹 쉰다", { happy: 3 }, "은퇴는 쉬라고 있는 것."]], { when: ageIn(60, 72) }),
  mk("grandcare", "old", "👶 손주 돌봄", "맞벌이하는 자녀가 손주를 봐달라고 한다.", [
    ["주중엔 내가 본다", { happy: 6, health: -4, social: 2 }, "손주가 나를 제일 좋아한다."],
    ["가끔만 봐준다", { happy: 3 }, "적당한 거리가 행복의 비결."]], { when: (S) => S.grandkids > 0 && S.age <= 80 }),
  mk("singing", "old", "🎤 노래자랑", "동네에서 노래자랑 대회가 열린다.", [
    ["무대에 오른다", 0.25, { happy: 15, social: 8 }, "인기상을 받았다! 🏅", { happy: 3 }, "박수는 많이 받았다."],
    ["관객석에서 응원", { happy: 4 }, "흥겨운 하루."]], { when: (S) => S.age >= 60 }),
  mk("alumni40", "old", "🎓 졸업 40주년", "에리카 동기들과 졸업 40주년 모임을 한다.", [
    ["참석한다", { happy: 10, social: 6 }, "호수공원에서 단체 사진을 찍었다."],
    ["영상 메시지만 보낸다", { happy: 3 }, "다들 그대로라고 한다."]], { once: true, when: (S) => S.age >= S.enrollAge + 44 }),
  mk("phishing", "old", "📱 수상한 문자", "'택배 주소 확인' 링크가 담긴 문자가 왔다.", [
    ["링크를 누른다", 0.3, {}, "다행히 진짜 택배 문자였다.", { money: -500, happy: -10 }, "보이스피싱이었다! 500만 원을 잃었다."],
    ["자녀에게 물어본다", { social: 2, smart: 1 }, "피싱이었다. 현명했다."]], { when: (S) => S.age >= 60 }),

  // ---------- 직장 추가 ----------
  mk("deptmove", "work", "🔄 부서 이동", "다른 부서로 옮길 기회가 생겼다.", [
    ["새로운 일에 도전", { spec: 6, happy: -2, social: 3 }, "새 업무를 배우고 있다."],
    ["지금 부서에 남는다", { social: 3 }, "익숙함이 최고다."]]),
  mk("bestemployee", "work", "🏅 우수사원 후보", "올해의 우수사원 후보에 올랐다.", [
    ["발표 심사에 임한다", (S) => clampP(0.25 + S.spec / 300 + S.social / 400), { happy: 10, money: 300, spec: 5 }, "우수사원 선정! 상금 300만 원!", { happy: -3 }, "아쉽게 2위."]]),
  mk("aitool", "work", "🤖 AI 도입", "회사에 AI 업무 도구가 도입됐다.", [
    ["적극적으로 활용한다", { spec: 8, smart: 3 }, "업무 시간이 절반으로 줄었다."],
    ["내 일자리가 불안하다", { happy: -4 }, "괜히 뉴스만 찾아본다."]]),
  mk("newboss", "work", "👤 새 팀장 부임", "새 팀장이 온다고 한다.", [
    ["두근두근 기다린다", 0.5, { happy: 8 }, "천사 같은 팀장님이다!", { happy: -8 }, "마이크로 매니징의 신이 왔다..."]]),
  mk("annualleave", "work", "🏝️ 연차 소진 기간", "남은 연차를 올해 안에 써야 한다.", [
    ["몰아서 해외여행", { happy: 10, money: -300 }, "발리에서 서핑을 배웠다."],
    ["쪼개서 쉰다", { happy: 6, health: 2 }, "금요일마다 쉬는 행복."],
    ["연차 수당으로 받는다", { money: 80, happy: -3 }, "돈은 좋은데 피곤하다."]]),
  mk("rumor", "work", "🗣️ 사내 소문", "나에 대한 이상한 소문이 돈다.", [
    ["무시한다", 0.6, {}, "소문은 금방 사라졌다.", { social: -6 }, "소문이 점점 커졌다."],
    ["정면으로 해명한다", (S) => clampP(0.4 + S.social / 200), { social: 5 }, "오해가 풀렸다.", { happy: -6 }, "더 어색해졌다."]]),
  mk("speaker", "work", "🎤 업계 컨퍼런스", "업계 컨퍼런스 발표 제안이 왔다.", [
    ["발표한다", (S) => clampP(0.4 + S.spec / 300), { spec: 10, social: 10 }, "발표가 화제가 되어 업계에 이름이 알려졌다.", { happy: -5 }, "청중 반이 졸았다."],
    ["사양한다", { happy: 2 }, "무대 체질은 아니다."]], { when: (S) => S.job && S.job.years >= 3 }),

  // ---------- 대학 추가 ----------
  mk("cherry", "univ", "🌸 호수공원 벚꽃", "캠퍼스 호수공원에 벚꽃이 만개했다.", [
    ["친구들과 사진을 찍는다", { happy: 6, social: 3 }, "인생 사진 건졌다."],
    ["혼자 산책한다", { happy: 4, health: 1 }, "봄바람이 좋다."]], { slots: [0] }),
  mk("libseat", "univ", "📚 도서관 자리 전쟁", "시험 기간, 도서관 자리가 없다.", [
    ["아침 7시에 줄 선다", { gpa: 0.1, health: -2 }, "명당을 차지했다."],
    ["학교 앞 카페로 간다", { money: -5, gpa: 0.05 }, "커피값이 쌓인다."]], { slots: [0, 2] }),
  mk("mentoring", "univ", "🧭 취업 멘토링", "현직자 멘토링 프로그램 참가자를 모집한다.", [
    ["신청한다", { spec: 6, social: 6 }, "멘토님이 자소서를 첨삭해줬다."],
    ["아직 이르다", { happy: 2 }, "저학년의 여유."]], { when: (S) => S.univYear >= 1 }),
  mk("gradtrip", "univ", "🎓 졸업 여행", "졸업을 앞두고 동기들과 여행을 계획한다.", [
    ["일본 여행", { money: -150, happy: 12, social: 6 }, "평생 기억할 추억."],
    ["캠퍼스에서 조촐하게", { happy: 5, social: 4 }, "학교 앞 치킨집에서 밤새 이야기했다."]], { once: true, slots: [1], when: (S) => S.univYear >= (S.dept.years || 4) - 1 }),

  // ---------- 군대 추가 ----------
  mk("snow", "military", "❄️ 제설 작전", "밤새 눈이 30cm 왔다.", [
    ["넉가래를 든다", { health: 4, happy: -4 }, "하늘에서 쓰레기가 내린다는 말을 이해했다."]]),
  mk("milphone", "military", "📱 일과 후 휴대폰", "일과 후 휴대폰 사용 시간이다.", [
    ["가족에게 영상통화", { happy: 6 }, "엄마가 울었다."],
    ["온라인 강의 수강", { spec: 4, smart: 2 }, "전역 후를 준비한다."]]),
  mk("squadleader", "military", "🎖️ 분대장 제안", "중대장님이 분대장을 맡아보라고 하신다.", [
    ["맡는다", { social: 6, spec: 4, happy: -3 }, "리더십을 배웠다."],
    ["사양한다", { happy: 3 }, "조용한 병장 생활."]], { once: true }),
);

// ---------- 생일 이벤트 (10년마다 한 번, 그 나이가 되면 꼭 나와요) ----------
// 스무 살은 입학과 겹쳐서 빼고, 대신 입학 첫 장면(새터)에서 시작해요
[
  [30, "🎂 서른 살", "앞자리가 3으로 바뀌었다.", [["인생 계획을 세운다", { smart: 3, happy: 3 }, "30대 버킷리스트를 썼다."], ["파티를 연다", { happy: 8, social: 5, money: -30 }, "친구들이 서른 축하 노래를 불러줬다."]]],
  [40, "🎂 마흔 살", "불혹. 흔들리지 않는 나이라는데...", [["건강을 챙기기로", { health: 5 }, "영양제를 한 움큼 샀다."], ["가족과 외식", { happy: 6 }, "아이들이 손편지를 써줬다."]]],
  [50, "🎂 쉰 살", "지천명. 하늘의 뜻을 알 나이.", [["지난 50년을 돌아본다", { happy: 5, smart: 2 }, "참 열심히 살았다."], ["버킷리스트 여행", { happy: 10, money: -300 }, "오로라를 보러 떠났다."]]],
  [61, "🎊 환갑", "어느덧 환갑이다.", [["가족 잔치", { happy: 12, social: 4, money: -200 }, "온 가족이 모여 축하해줬다."], ["조용한 여행", { happy: 8, money: -150 }, "배우자와 둘만의 시간을 보냈다."]]],
  [70, "🎊 칠순", "일흔 번째 생일이다.", [["가족과 사진관에", { happy: 10 }, "3대가 함께 가족사진을 찍었다."]]],
  [80, "🎊 팔순", "여든 번째 생일. 건강하게 여기까지 왔다.", [["감사 인사를 전한다", { happy: 12, social: 3 }, "모두에게 고맙다고 말했다."]]],
  [100, "💯 백 세", "100번째 생일이다! 동네 뉴스에 나왔다.", [["초를 불어 끈다", { happy: 20 }, "100개의 초는 다 못 불었다."]]],
].forEach(([age, title, text, choices]) => {
  EVENTS.push(mk(`bday${age}`, "life", title, text, choices, { once: true, urgent: true, when: (S) => S.age === age }));
});
