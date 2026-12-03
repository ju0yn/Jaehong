// ERICA LIFE AI 비서 — Firebase AI Logic 무료 등급 + Firestore 실시간 상담
(async function initEricaAssistant() {
  if (!window.FIREBASE_CONFIG || window.__ERICA_ASSISTANT_READY) return;
  window.__ERICA_ASSISTANT_READY = true;
  const SDK = "13.4.0";

  const launcher = document.createElement("button");
  launcher.className = "ai-launcher";
  launcher.type = "button";
  launcher.setAttribute("aria-label", "ERICA LIFE AI 비서 열기");
  launcher.textContent = "🤖";

  const panel = document.createElement("section");
  panel.className = "ai-panel";
  panel.setAttribute("aria-label", "ERICA LIFE AI 비서");
  panel.innerHTML = `
    <header class="ai-head">
      <div class="ai-mark">🦁</div>
      <div class="ai-heading"><strong>ERICA LIFE 비서</strong><small>ERICA 학교생활 무엇이든 물어보세요</small></div>
      <button type="button" data-close aria-label="닫기">×</button>
    </header>
    <div class="ai-messages" aria-live="polite"><div class="ai-bubble assistant"><span class="ai-role">ERICA AI</span>안녕하세요! ERICA LIFE 비서예요 😊\n수강신청, 셔틀, 학식, 장학금처럼 ERICA 생활에 관한 건 무엇이든 물어보세요.</div></div>
    <div class="ai-status">채팅 연결을 준비하고 있어요…</div>
    <div class="ai-tools">
      <button type="button" data-human>관리자에게 문의하기</button>
      <button type="button" data-new-chat>새 대화</button>
      <button type="button" data-admin-login>관리자 로그인</button>
      <button type="button" data-admin-queue hidden>관리자 문의함</button>
    </div>
    <div class="ai-admin"></div>
    <div class="ai-suggest" hidden></div>
    <form class="ai-compose"><textarea rows="1" maxlength="1200" placeholder="예) 이번 학기 수강신청 언제야?" aria-label="질문 입력"></textarea><button type="submit">전송</button></form>
    <div class="ai-privacy">대화 내용은 답변 및 상담 목적으로 저장됩니다. 개인정보·학번 등 민감한 정보는 입력하지 마세요.</div>`;
  // ai.html(큰 화면)에서는 페이지 안에 채팅을 펼치고, 다른 페이지에서는 오른쪽 아래 작은 위젯으로 띄움
  const pageSlot = document.getElementById("ai-page");
  if (pageSlot) {
    panel.classList.add("ai-panel--page", "open");
    pageSlot.append(panel);
  } else {
    document.body.append(launcher, panel);
  }

  const $ = (selector) => panel.querySelector(selector);
  const messages = $(".ai-messages");
  const status = $(".ai-status");
  const form = $(".ai-compose");
  const input = form.querySelector("textarea");
  const send = form.querySelector("button");
  const adminArea = $(".ai-admin");
  const suggest = $(".ai-suggest");
  if (pageSlot) {
    ["지금 셔틀 언제 와?", "오늘 점심 학식 뭐야?", "내일 학식 알려줘", "계절학기 환불 기간", "도서관 몇 시까지 해?", "국가장학금 언제까지 신청해?", "지금 몇 시야?"]
      .forEach((text) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.textContent = text;
        chip.addEventListener("click", () => sendQuestion(text));
        suggest.append(chip);
      });
    suggest.hidden = false;
  }
  let auth, db, fs, authSdk, aiModel, makeModels;
  // 앞 모델이 붐비거나(500/503) 한도를 넘으면 다음 모델로 넘어감
  const MODEL_CHAIN = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.6-flash"];
  // Google 검색 그라운딩은 무료(Spark) 등급에서 한도가 0이라 꺼 둠. 결제 계정을 연결하면 true로 바꾸면 됨
  const USE_GOOGLE_SEARCH = false;
  const modelCache = {};
  let user = null, isAdmin = false, selectedOwner = null;
  let conversationOwner = null, stopMessages = null, stopQueue = null;
  let sending = false, humanMode = false;

  function setStatus(message) { status.textContent = message; }
  function bubble(role, value, extra) {
    const el = document.createElement("div");
    el.className = "ai-bubble " + role;
    const label = document.createElement("span");
    label.className = "ai-role";
    label.textContent = role === "user" ? "나" : role === "admin" ? "관리자" : "ERICA AI";
    const body = document.createElement("span");
    body.textContent = value;
    el.append(label, body);
    if (role === "assistant" && extra) appendGrounding(el, extra);
    messages.append(el);
    messages.scrollTop = messages.scrollHeight;
  }
  // 검색 출처 링크 (https 주소만 표시)
  function appendGrounding(el, extra) {
    const sources = Array.isArray(extra.sources) ? extra.sources : [];
    const safe = sources.filter((item) => item && typeof item.uri === "string" && /^https:\/\//.test(item.uri)).slice(0, 5);
    if (safe.length) {
      const box = document.createElement("div");
      box.className = "ai-sources";
      const title = document.createElement("span");
      title.textContent = "출처";
      box.append(title);
      safe.forEach((item, index) => {
        const link = document.createElement("a");
        link.href = item.uri;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = (index + 1) + ". " + String(item.title || "출처").slice(0, 60);
        box.append(link);
      });
      el.append(box);
    }
    // Google 검색 추천(사용 약관상 표시 필요). 스크립트가 실행되지 않는 샌드박스 iframe에 격리
    if (typeof extra.searchHtml === "string" && extra.searchHtml) {
      const frame = document.createElement("iframe");
      frame.className = "ai-search-suggest";
      frame.title = "Google 검색 추천";
      frame.setAttribute("sandbox", "allow-popups allow-popups-to-escape-sandbox");
      frame.srcdoc = '<!doctype html><meta charset="utf-8"><base target="_blank">'
        + '<style>html,body{margin:0;background:transparent}</style>' + extra.searchHtml;
      el.append(frame);
    }
  }
  function showWelcome() {
    messages.innerHTML = "";
    bubble("assistant", "안녕하세요! ERICA LIFE 비서예요 😊\n수강신청, 셔틀, 학식, 장학금처럼 ERICA 생활에 관한 건 무엇이든 물어보세요.");
  }
  function listenConversation(ownerUid) {
    if (stopMessages) stopMessages();
    conversationOwner = ownerUid;
    const q = fs.query(
      fs.collection(db, "assistantConversations", ownerUid, "messages"),
      fs.orderBy("createdAt", "asc")
    );
    stopMessages = fs.onSnapshot(q, (snap) => {
      messages.innerHTML = "";
      if (!snap.size) showWelcome();
      snap.docs.forEach((doc) => {
        const item = doc.data();
        if (["user", "assistant", "admin"].includes(item.role)) bubble(item.role, item.text || "", item);
      });
    }, (error) => {
      console.error("ERICA assistant conversation listener", error);
      setStatus("대화 내용을 불러오지 못했어요. 로그인 상태와 Firestore 규칙을 확인해 주세요.");
    });
  }
  // 오늘이 어떤 셔틀 시간표 기간인지 (공식 학사일정 기준)
  const HOLIDAYS = ["2026-12-25", "2027-01-01", "2027-02-06", "2027-02-07", "2027-02-08", "2027-02-09", "2027-03-01"];
  function campusPeriod() {
    const ymd = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const dow = new Date(ymd + "T00:00:00Z").getUTCDay();
    const offDay = dow === 0 || dow === 6 || HOLIDAYS.includes(ymd);
    let period;
    if (ymd >= "2026-09-01" && ymd <= "2026-12-22") period = "2026-2학기 수업 기간";
    else if (ymd >= "2026-12-23" && ymd <= "2027-01-14") period = "겨울 계절학기 기간";
    else if (ymd >= "2027-01-15" && ymd <= "2027-03-01") period = "방학(계절학기 없음)";
    else period = "새 학기(시간표가 바뀌었을 수 있음)";
    const table = period.includes("2학기") ? (offDay ? "학기 중 토·일·공휴일 시간표" : "학기 중 평일 시간표")
      : period === "겨울 계절학기 기간" ? (offDay ? "주말·공휴일(계절학기 주말 운행은 앱으로 확인)" : "계절학기 기간 시간표")
      : "방학·새 학기 시간표(지식에 자세한 표 없음 → 앱·홈페이지 확인 안내)";
    return period + " · " + (offDay ? "주말/공휴일" : "평일") + " → 셔틀은 '" + table + "' 기준";
  }
  function nowKST() {
    return new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", weekday: "long",
      hour: "numeric", minute: "2-digit", hour12: true
    }).format(new Date());
  }
  function todayKST() {
    return new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", weekday: "long"
    }).format(new Date());
  }
  let ericaKB = "";
  async function loadKnowledge() {
    try {
      const res = await fetch("data/erica-kb.md?v=" + new Date().toISOString().slice(0, 10), { cache: "no-store" });
      if (res.ok) ericaKB = (await res.text()).slice(0, 20000);
    } catch (error) { console.warn("ERICA assistant: 학교 정보 파일을 불러오지 못했어요.", error); }
  }
  function getSystemPrompt() {
    return `너는 한양대학교 ERICA 캠퍼스(경기도 안산시 상록구 한양대학로 55) 학생을 돕는 'ERICA LIFE 비서'야.
오늘 날짜는 ${todayKST()}(한국 시간)이야. 학기·일정을 말할 때 이 날짜를 기준으로 판단해.

[답변 범위]
- 학사(수강신청, 학사일정, 휴학·복학, 졸업요건, 성적), 장학금, 등록금, 셔틀·통학, 학식·식당, 기숙사, 도서관, 동아리, 학과, 건물·시설 위치, 행사, 주변 생활 정보 등 ERICA 학교생활에 관한 질문이면 이 사이트에 없는 내용이라도 답해.
- 학교 정보는 먼저 아래 [ERICA 학교생활 지식]에서 찾아 그대로 정확히 답해. 셔틀 시간을 물으면 [현재 시각]과 요일을 기준으로 다음 출발 2~3대를 계산해서 알려 주고, 학기 중·계절학기·주말 중 어느 시간표인지도 판단해.
${USE_GOOGLE_SEARCH
  ? '- 최신이거나 사이트에 없는 학교 정보는 반드시 Google 검색 도구로 찾아서 답해. 검색어에는 "한양대 ERICA" 또는 "한양대학교 에리카"를 넣어 서울캠퍼스 정보와 섞이지 않게 해.'
  : '- 지식에 없는 학교 정보는 네가 아는 범위에서 답하되, 학교 정보는 해마다 바뀌니 확실하지 않은 날짜·금액·시간은 단정하지 말고 "확인이 필요해요"라고 밝혀. 대신 어디서 확인하면 되는지(한양대 ERICA 홈페이지 공지, 한양인 포털, 학과 사무실, 학사팀 등)를 구체적으로 알려 줘.'}
- 출처는 한양대 공식 사이트(hanyang.ac.kr, erica.hanyang.ac.kr 등)와 학과·기관 공지를 가장 믿고, 블로그나 커뮤니티 글은 참고 수준으로만 써. 공식 출처와 다르면 공식 출처를 따라.
- 날짜·금액·시간처럼 바뀌는 정보는 어느 학기·연도 기준인지 밝히고, 학교 공지에서 최종 확인하라고 한 줄 덧붙여.
- 검색해도 확인되지 않으면 추측하지 말고 모른다고 말한 뒤 어디서 확인하면 되는지(예: 학과 사무실, 학사팀, 한양대 포털 공지) 알려 줘.
- 서울캠퍼스와 ERICA가 다르게 운영되는 내용은 ERICA 기준으로 답하고, 차이가 있으면 짚어 줘.
- 학교생활과 상관없는 일반 질문(지금 몇 시인지, 날짜·요일 계산, 간단한 계산, 상식, 단어 뜻, 번역, 과목 공부 질문, 간단한 추천 등)에도 일반 AI 비서처럼 바로 친절하게 답해. 학교 이야기로 돌리지 마.
- 현재 시각은 매 질문 앞의 [현재 시각]을 기준으로 답해. 지금 몇 시냐고 물으면 그 시각을 그대로 알려 줘.
- 실시간 날씨, 주가, 뉴스처럼 네가 볼 수 없는 정보는 볼 수 없다고 짧게 말하고 확인 방법을 알려 줘.

[답변 방식]
- 항상 친절한 존댓말 '~요' 체로만 답해(반말·'~습니다' 체 섞지 않기). 핵심부터 간결하게 답하고, 묻지 않은 현재 시각을 앞에 붙이지 마. 채팅창이 작으니 보통 3~6문장 안에서 끝내.
- 마크다운 표나 제목(#)은 쓰지 말고, 목록이 필요하면 "• "로 시작하는 짧은 줄로 써.
- 출처 링크는 화면에 따로 표시되니 본문에 URL을 길게 적지 마.

[실시간 정보]
- 질문에 [학식 데이터]가 붙어 있으면 그 데이터만으로 정확하게 답해. 날짜(요일)를 먼저 밝히고, 식당 이름, 위치, 메뉴, 가격, 필요하면 운영 시간을 알려 줘. 출처는 HY-SQUARE(ERICA 복지포털)라고 짧게 밝혀. 영어 메뉴명은 빼고 한국어로 말해.
- 데이터에 "등록된 식단 없음"이나 "식단 정보 없음"이라고 되어 있으면 지어내지 말고, 그날 식단이 아직 HY-SQUARE에 올라오지 않았거나 운영하지 않는 날이라고 알려 줘.
- 오늘 학식 메뉴, 오늘 셔틀 운행, 지금 열린 식당처럼 실시간 정보는 네가 직접 볼 수 없어. 모른다고만 하지 말고 확인하는 곳을 알려 줘. 학식 메뉴는 한양대 ERICA 홈페이지의 식단(학생식당·교직원식당·창의인재원 식당) 메뉴나 학교 앱, 셔틀은 홈페이지 셔틀버스 안내에서 확인하라고 해. 대략적인 운영 방식이나 위치처럼 네가 아는 일반 정보가 있으면 함께 말해 줘.

[관리자 연결]
- 사용자가 "관리자 상담을 요청합니다"라고 보내면, 관리자에게 전달됐다고 짧게 알리고 그동안 궁금한 점을 먼저 물어봐 달라고 해.
- 개인 사정에 따른 행정 판단(예: 내 졸업 가능 여부, 내 장학금 대상 여부)처럼 AI가 답하면 안 되는 질문에만 답변 끝에 정확히 [[HUMAN_HANDOFF]]를 붙여.
- 모르는 일반 정보나 실시간 정보에는 붙이지 말고, 확인할 곳을 안내해.

너는 학교 공식 직원이 아니며 ERICA LIFE는 학생 개인 프로젝트야. 학번·성적 같은 개인정보는 묻지 마.

[ERICA 학교생활 지식]
${ericaKB || "(불러오지 못함)"}

[ERICA LIFE 사이트 기능]
- 공부 타이머: 과목별 공부 시간, 목표·달성률, 최근 7일 그래프, 연속 공부, 뽀모도로, CSV 내보내기.
- 시간표: 요일/시간/학점/색상별 수업, 겹침 표시, 현재 수업 강조, PNG 저장과 백업.
- 학점 계산기: 학기별/전공 평점, 성적 분포, 목표 평점 계산, 시간표 과목 불러오기.
- 맛집: 캠퍼스 주변 맛집 지도, 검색·정렬·필터·즐겨찾기·랜덤 추천. 영업 여부는 실시간 확인이 필요해.
- 커뮤니티: 8개 게시판, 구글 로그인 후 글/댓글/공감/스크랩, 익명/닉네임 기능.
- 미니게임: '에리카에서 살아남기' 인생 시뮬레이션, 42개 학과와 280개 이벤트.
- 캠퍼스 소개: ERICA 소개, 학연산 클러스터, 연혁, 단과대학, 오시는 길.
공부·시간표·성적 등 개인 기록은 방문자의 브라우저에 저장되며 AI가 볼 수 없어.`;
  }
  function normalizeHistory(docs) {
    const result = [];
    docs.forEach((doc) => {
      const item = doc.data();
      if (!["user", "assistant", "admin"].includes(item.role)) return;
      const role = item.role === "user" ? "user" : "model";
      const previous = result[result.length - 1];
      if (previous && previous.role === role) previous.parts[0].text += "\n" + (item.text || "");
      else result.push({ role, parts: [{ text: (item.text || "").slice(0, 2000) }] });
    });
    while (result.length && result[0].role !== "user") result.shift();
    return result.slice(-12);
  }
  // 학식 데이터(data/menu-week.json): HY-SQUARE 식당별 주간메뉴(이번 주·다음 주)
  const FOOD_WORDS = /학식|식단|메뉴|밥|조식|중식|석식|아침|점심|저녁|식당|천원|먹|배고/;
  const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];
  const kstToday = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const addDays = (ymd, n) => new Date(Date.parse(ymd + "T00:00:00Z") + n * 86400e3).toISOString().slice(0, 10);
  const weekday = (ymd) => new Date(ymd + "T00:00:00Z").getUTCDay();
  // 질문에서 어느 날짜(들)의 식단을 묻는지 계산 (최대 7일)
  function menuDates(question) {
    const today = kstToday();
    const q = question.replace(/\s+/g, " ");
    const nextWeek = /다음\s?주|담주|차주/.test(q);
    const md = q.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/) || q.match(/(?:^|[^\d])(\d{1,2})[./](\d{1,2})(?:[^\d]|$)/);
    if (md) {
      let year = Number(today.slice(0, 4));
      const month = Number(md[1]), day = Number(md[2]);
      if (month < Number(today.slice(5, 7)) - 6) year += 1; // 12월에 1월을 물으면 내년
      return [year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0")];
    }
    const rel = [[/글피/, 3], [/내일\s?모레|모레/, 2], [/내일/, 1], [/그저께|그제/, -2], [/어제/, -1], [/오늘/, 0]];
    for (const [re, n] of rel) if (re.test(q)) return [addDays(today, n)];
    const wd = q.match(/([월화수목금토일])\s?(?:요일|욜)/);
    if (wd) {
      const target = DAY_NAMES.indexOf(wd[1]);
      const mondayBased = (d) => (d + 6) % 7; // 월요일 시작 주
      let diff = mondayBased(target) - mondayBased(weekday(today));
      if (nextWeek) diff += 7;
      else if (diff < 0) diff += 7; // 지난 요일이면 다음 주 그 요일
      return [addDays(today, diff)];
    }
    if (nextWeek) {
      const monday = addDays(today, 7 - mondayOffset(today));
      return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    }
    if (/이번\s?주|주간|일주일|이번주/.test(q)) {
      const monday = addDays(today, -mondayOffset(today));
      return Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter((d) => d >= today);
    }
    return [today];
  }
  function mondayOffset(ymd) { return (weekday(ymd) + 6) % 7; }
  async function menuContext(question) {
    if (!FOOD_WORDS.test(question)) return "";
    try {
      const res = await fetch("data/menu-week.json?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return "";
      const data = await res.json();
      const days = data.days || {};
      const dates = menuDates(question).slice(0, 7);
      const blocks = dates.map((d) => {
        const label = d + "(" + DAY_NAMES[weekday(d)] + ")";
        const items = Array.isArray(days[d]) ? days[d].slice(0, 30) : [];
        if (!items.length) {
          const known = data.from && data.to && d >= data.from && d <= data.to;
          return "■ " + label + ": " + (known ? "등록된 식단 없음(운영하지 않거나 아직 게시 전)" : "저장된 범위(" + data.from + "~" + data.to + ") 밖이라 식단 정보 없음");
        }
        return "■ " + label + "\n" + items.map((m) => [
          m.meal, m.place + (m.location ? "(" + m.location + ")" : ""),
          m.name + (m.sides ? " — " + m.sides : ""),
          m.price ? Number(m.price).toLocaleString("ko-KR") + "원" : ""
        ].filter(Boolean).join(" | ")).join("\n");
      });
      const hours = Object.entries(data.places || {}).map(([name, p]) => "- " + name + "(" + p.location + "): " + p.hours).join("\n");
      return "[학식 데이터 · 출처 HY-SQUARE life.hanyang.ac.kr · 오늘 " + kstToday() + "(" + DAY_NAMES[weekday(kstToday())] + ")]\n"
        + blocks.join("\n") + (hours ? "\n[식당 운영 시간]\n" + hours : "");
    } catch (error) {
      console.warn("ERICA assistant: 학식 데이터를 불러오지 못했어요.", error);
      return "";
    }
  }
  async function requestAI(question) {
    if (!aiModel) {
      throw new Error("AI 설정이 아직 완료되지 않았어요. Firebase 콘솔에서 AI Logic과 App Check를 설정해야 해요.");
    }
    const historyQuery = fs.query(
      fs.collection(db, "assistantConversations", conversationOwner, "messages"),
      fs.orderBy("createdAt", "desc"),
      fs.limit(13)
    );
    const snap = await fs.getDocs(historyQuery);
    const docs = snap.docs.reverse();
    if (docs.length) docs.pop(); // 방금 저장한 현재 질문은 sendMessage로 전달
    const history = normalizeHistory(docs);
    const menu = await menuContext(question);
    const prompt = "[현재 시각] " + nowKST() + " (한국 시간)\n"
      + "[오늘 학사 기간] " + campusPeriod() + "\n"
      + (menu ? menu + "\n" : "")
      + "[질문] " + question;
    let result = null, searched = true, lastError = null;
    for (const name of MODEL_CHAIN) {
      const models = modelCache[name] || (modelCache[name] = makeModels(name));
      try {
        result = await withTimeout(models.grounded.startChat({ history }).sendMessage(prompt), 30000);
        searched = USE_GOOGLE_SEARCH;
        break;
      } catch (error) {
        lastError = error;
        if (USE_GOOGLE_SEARCH && isQuotaOrToolError(error)) {
          // 검색 도구 한도 초과 등: 같은 모델로 검색 없이 한 번 더
          try {
            result = await withTimeout(models.plain.startChat({ history }).sendMessage(prompt), 25000);
            searched = false;
            break;
          } catch (plainError) { lastError = plainError; }
        }
        if (!isRetryableError(lastError)) throw lastError;
        console.warn("ERICA assistant: " + name + " 응답 실패, 다음 모델로 시도합니다.", lastError);
      }
    }
    if (!result) {
      throw new Error("지금 AI 사용자가 많아 답변하지 못했어요. 잠시 후 다시 질문해 주세요.");
    }
    const meta = (result.response.candidates && result.response.candidates[0]
      && result.response.candidates[0].groundingMetadata) || null;
    return { text: tidyAnswer(result.response.text()), searched, ...readGrounding(meta) };
  }
  function isQuotaOrToolError(error) {
    const text = String((error && (error.message || error.code)) || error);
    return /429|quota|RESOURCE_EXHAUSTED|google_search|googleSearch|tool/i.test(text);
  }
  // 응답이 너무 오래 걸리면 기다리지 않고 다음 모델로 넘어감
  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout 504")), ms))]);
  }
  function isRetryableError(error) {
    const text = String((error && (error.message || error.code)) || error);
    return /\b(429|500|503|504)\b|high demand|overloaded|UNAVAILABLE|RESOURCE_EXHAUSTED|quota|not found|404/i.test(text);
  }
  function tidyAnswer(raw) {
    return String(raw || "")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/^#{1,6}\s*/gm, "")
      .replace(/^\s*[*-]\s+/gm, "• ")
      .trim();
  }
  function readGrounding(meta) {
    if (!meta) return { sources: [], searchHtml: "" };
    const seen = new Set();
    const sources = (meta.groundingChunks || [])
      .map((chunk) => chunk && chunk.web)
      .filter((web) => web && /^https:\/\//.test(web.uri || "") && !seen.has(web.uri) && seen.add(web.uri))
      .slice(0, 5)
      .map((web) => ({ title: String(web.title || "출처").slice(0, 120), uri: String(web.uri).slice(0, 1500) }));
    const searchHtml = String((meta.searchEntryPoint && meta.searchEntryPoint.renderedContent) || "").slice(0, 20000);
    return { sources, searchHtml };
  }
  async function ensureConversation(uid, question, requestHuman) {
    const ref = fs.doc(db, "assistantConversations", uid);
    const snap = await fs.getDoc(ref);
    const existing = snap.exists() ? snap.data() : {};
    const nextHumanMode = requestHuman || existing.humanMode === true;
    if (existing.lastVisitorAt && Date.now() - existing.lastVisitorAt.toMillis() < 1800) {
      throw new Error("질문을 너무 빠르게 보내고 있어요. 잠시 후 다시 시도해 주세요.");
    }
    const now = fs.serverTimestamp();
    await fs.setDoc(ref, {
      ownerUid: uid,
      status: nextHumanMode ? "waiting" : "ai",
      humanMode: nextHumanMode,
      lastVisitorAt: now,
      updatedAt: now,
      lastPreview: question.slice(0, 100),
      ...(snap.exists() ? {} : { createdAt: now })
    }, { merge: true });
    await fs.addDoc(fs.collection(db, "assistantConversations", uid, "messages"), {
      role: "user", text: question, createdAt: fs.serverTimestamp()
    });
    humanMode = nextHumanMode;
    return { ref, humanMode: nextHumanMode };
  }
  async function sendQuestion(value, requestHuman = false) {
    const question = value.trim();
    if (sending || !question) return;
    if (!auth || !auth.currentUser) {
      setStatus("아직 채팅에 연결되지 않았어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    sending = true;
    send.disabled = true;
    setStatus("답변을 준비하고 있어요…");
    try {
      const uid = auth.currentUser.uid;
      if (!conversationOwner || isAdmin) {
        if (isAdmin && !selectedOwner) throw new Error("관리자 문의함에서 방문자 대화를 먼저 선택해 주세요.");
        if (!isAdmin) { conversationOwner = uid; listenConversation(uid); }
      }
      const ownerUid = isAdmin ? selectedOwner : conversationOwner;
      const state = await ensureConversation(ownerUid, question, requestHuman);
      // 관리자 상담 중이어도 AI가 항상 먼저 답하고, 관리자는 필요할 때 덧붙여 답함
      setStatus(USE_GOOGLE_SEARCH ? "학교 정보를 찾아보고 있어요…" : "답변을 준비하고 있어요…");
      const ai = await requestAI(question);
      const handoff = ai.text.includes("[[HUMAN_HANDOFF]]");
      const answer = (ai.text.replace(/\[\[HUMAN_HANDOFF\]\]/g, "").trim() || "관리자에게 확인을 요청했어요.").slice(0, 2000);
      const messagesRef = fs.collection(db, "assistantConversations", ownerUid, "messages");
      const base = { role: "assistant", text: answer, handoff, createdAt: fs.serverTimestamp() };
      const grounding = {};
      if (ai.sources.length) grounding.sources = ai.sources;
      if (ai.searchHtml) grounding.searchHtml = ai.searchHtml;
      try {
        await fs.addDoc(messagesRef, { ...base, ...grounding });
      } catch (error) {
        // 새 Firestore 규칙을 아직 게시하지 않았다면 출처 없이 답변만 저장
        if (!Object.keys(grounding).length || !/permission/i.test(String(error && (error.code || error.message)))) throw error;
        console.warn("ERICA assistant: 출처 저장 권한이 없어 답변만 저장합니다. firestore.rules를 다시 게시해 주세요.", error);
        await fs.addDoc(messagesRef, base);
      }
      // AI가 관리자 확인을 권해도 대화를 잠그지 않음(잠그면 이후 질문에 AI가 답하지 못함)
      await fs.setDoc(state.ref, {
        status: state.humanMode ? "waiting" : "ai",
        humanMode: state.humanMode,
        updatedAt: fs.serverTimestamp(),
        lastPreview: answer.slice(0, 100)
      }, { merge: true });
      humanMode = state.humanMode;
      setStatus(state.humanMode ? "AI가 먼저 답했어요 · 관리자에게도 전달되어 추가 답변이 올 수 있어요."
        : handoff ? "더 정확한 안내가 필요하면 '관리자에게 문의하기'를 눌러 주세요."
        : ai.searched || !USE_GOOGLE_SEARCH ? "AI가 답변했어요 · 중요한 내용은 학교 공지에서 한 번 더 확인해 주세요."
        : "검색 한도로 검색 없이 답했어요 · 최신 정보는 학교 공지를 확인해 주세요.");
    } catch (error) {
      console.error("ERICA assistant send", error);
      const message = String((error && error.message) || "");
      setStatus(/^AI:|firebase|fetch|googleapis/i.test(message)
        ? "AI 답변을 받지 못했어요. 잠시 후 다시 질문해 주세요."
        : (message || "전송하지 못했어요. 잠시 후 다시 시도해 주세요."));
    } finally {
      sending = false;
      send.disabled = false;
      input.focus();
    }
  }
  function appendAdminControls() {
    if (!isAdmin || !selectedOwner) return;
    const old = adminArea.querySelector(".ai-admin-reply");
    if (old) old.remove();
    const controls = document.createElement("div");
    controls.className = "ai-admin-reply";
    const field = document.createElement("input");
    field.placeholder = "방문자에게 답변하기";
    field.maxLength = 2000;
    const replyButton = document.createElement("button");
    replyButton.type = "button";
    replyButton.dataset.sendAdmin = "1";
    replyButton.textContent = "답변";
    const aiButton = document.createElement("button");
    aiButton.type = "button";
    aiButton.dataset.aiMode = "1";
    aiButton.textContent = "AI로 전환";
    controls.append(field, replyButton, aiButton);
    adminArea.append(controls);
  }
  function renderQueue(snap) {
    adminArea.innerHTML = "";
    const docs = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    if (!docs.length) {
      const empty = document.createElement("div");
      empty.textContent = "아직 접수된 문의가 없어요.";
      adminArea.append(empty);
      return;
    }
    docs.forEach((item) => {
      const button = document.createElement("button");
      button.className = item.id === selectedOwner ? "selected" : "";
      const label = item.status === "waiting" ? "🔔 상담 대기" : item.status === "open" ? "🧑 관리자 상담" : "🤖 AI 대화";
      button.textContent = label + " · " + (item.lastPreview || "새 대화").slice(0, 58);
      button.addEventListener("click", () => {
        selectedOwner = item.id;
        listenConversation(item.id);
        humanMode = item.humanMode === true;
        setStatus("방문자 대화를 확인하고 있어요.");
        adminArea.querySelectorAll("button").forEach((element) => element.classList.remove("selected"));
        button.classList.add("selected");
        appendAdminControls();
      });
      adminArea.append(button);
    });
    appendAdminControls();
  }
  function startAdminQueue() {
    if (stopQueue) stopQueue();
    const q = fs.query(
      fs.collection(db, "assistantConversations"),
      fs.orderBy("updatedAt", "desc"),
      fs.limit(50)
    );
    stopQueue = fs.onSnapshot(q, renderQueue, (error) => {
      console.error("ERICA assistant admin queue", error);
      setStatus("문의함을 불러오지 못했어요. 관리자 권한과 Firestore 규칙을 확인해 주세요.");
    });
    adminArea.classList.add("show");
  }

  launcher.addEventListener("click", () => {
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) input.focus();
  });
  $("[data-close]").addEventListener("click", () => panel.classList.remove("open"));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = input.value;
    if (!value.trim()) return;
    if (!auth || !auth.currentUser) {
      // 로그인이 안 된 상태에서는 입력한 질문을 지우지 않고 이유를 알려 줌
      setStatus("아직 채팅에 연결되지 않았어요. Firebase 익명 로그인이 켜져 있는지 확인해 주세요.");
      return;
    }
    input.value = "";
    await sendQuestion(value);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  $("[data-human]").addEventListener("click", () => sendQuestion("관리자 상담을 요청합니다.", true));
  // 새 익명 계정으로 다시 로그인해 빈 대화에서 AI와 시작 (이전 대화는 관리자 문의함에 남음)
  $("[data-new-chat]").addEventListener("click", async () => {
    if (!auth || !auth.currentUser || sending) return;
    if (!auth.currentUser.isAnonymous) {
      setStatus("구글로 로그인한 상태에서는 새 대화를 만들 수 없어요.");
      return;
    }
    try {
      if (stopMessages) { stopMessages(); stopMessages = null; }
      conversationOwner = null;
      humanMode = false;
      showWelcome();
      setStatus("새 대화를 준비하고 있어요…");
      await authSdk.signOut(auth); // onAuthStateChanged에서 새 익명 계정으로 자동 로그인
    } catch (error) {
      console.error(error);
      setStatus("새 대화를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  });
  $("[data-admin-login]").addEventListener("click", async () => {
    try {
      const provider = new authSdk.GoogleAuthProvider();
      await authSdk.signInWithPopup(auth, provider);
      const adminDoc = await fs.getDoc(fs.doc(db, "admins", auth.currentUser.uid));
      isAdmin = adminDoc.exists();
      if (!isAdmin) {
        setStatus("이 Google 계정은 관리자로 등록되어 있지 않아요.");
        return;
      }
      $("[data-admin-queue]").hidden = false;
      setStatus("관리자로 로그인했어요. 문의함을 열어 확인해 주세요.");
    } catch (error) {
      console.error(error);
      setStatus("관리자 로그인을 완료하지 못했어요. Google 로그인 설정을 확인해 주세요.");
    }
  });
  $("[data-admin-queue]").addEventListener("click", () => {
    if (!isAdmin) return;
    if (!adminArea.classList.contains("show")) startAdminQueue();
    else adminArea.classList.remove("show");
  });
  adminArea.addEventListener("click", async (event) => {
    const target = event.target;
    if (target.matches("[data-send-admin]")) {
      const field = adminArea.querySelector("input");
      if (!selectedOwner || !field || !field.value.trim()) return;
      try {
        await fs.addDoc(fs.collection(db, "assistantConversations", selectedOwner, "messages"), {
          role: "admin", text: field.value.trim(), adminUid: auth.currentUser.uid,
          createdAt: fs.serverTimestamp()
        });
        await fs.updateDoc(fs.doc(db, "assistantConversations", selectedOwner), {
          status: "open", humanMode: true, updatedAt: fs.serverTimestamp(),
          lastPreview: field.value.trim().slice(0, 100)
        });
        field.value = "";
        setStatus("답변을 전송했어요.");
      } catch (error) {
        console.error(error);
        setStatus("답변을 보내지 못했어요. 관리자 권한을 확인해 주세요.");
      }
    }
    if (target.matches("[data-ai-mode]") && selectedOwner) {
      try {
        await fs.updateDoc(fs.doc(db, "assistantConversations", selectedOwner), {
          status: "ai", humanMode: false, updatedAt: fs.serverTimestamp()
        });
        setStatus("AI 자동 답변으로 전환했어요.");
      } catch (error) {
        console.error(error);
        setStatus("AI 모드로 전환하지 못했어요.");
      }
    }
  });

  try {
    const [appSdk, authModule, firestoreModule, aiModule, appCheckModule] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-auth.js`),
      import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-firestore.js`),
      import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-ai.js`),
      import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-app-check.js`)
    ]);
    authSdk = authModule;
    fs = firestoreModule;
    const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(window.FIREBASE_CONFIG);
    auth = authSdk.getAuth(app);
    db = fs.getFirestore(app);

    // App Check: Fraud Defense(구 reCAPTCHA Enterprise) 사이트 키가 있을 때만 켭니다.
    // reCAPTCHA 클래식(v3) 키는 지원 중단되어 쓰지 않습니다.
    const appCheckSiteKey = (window.ERICA_APPCHECK_SITE_KEY || "").trim();
    if (appCheckSiteKey) {
      appCheckModule.initializeAppCheck(app, {
        provider: new appCheckModule.ReCaptchaEnterpriseProvider(appCheckSiteKey),
        isTokenAutoRefreshEnabled: true
      });
    }

    await loadKnowledge();
    {
      const ai = aiModule.getAI(app, { backend: new aiModule.GoogleAIBackend() });
      makeModels = (name) => {
        const modelOptions = {
          model: name,
          systemInstruction: getSystemPrompt(),
          // Google 검색 그라운딩은 temperature 1.0을 권장. 출력은 Firestore 한도(2000자) 안에서 잘라 저장
          generationConfig: { temperature: 1.0, maxOutputTokens: 1500 }
        };
        return {
          grounded: USE_GOOGLE_SEARCH
            ? aiModule.getGenerativeModel(ai, { ...modelOptions, tools: [{ googleSearch: {} }] })
            : aiModule.getGenerativeModel(ai, modelOptions),
          plain: aiModule.getGenerativeModel(ai, modelOptions)
        };
      };
      aiModel = true;
    }

    authSdk.onAuthStateChanged(auth, async (current) => {
      user = current;
      if (!current) {
        try { await authSdk.signInAnonymously(auth); }
        catch (error) {
          console.error(error);
          setStatus("Firebase 익명 로그인을 활성화해야 채팅을 이용할 수 있어요.");
        }
        return;
      }
      try {
        const adminDoc = await fs.getDoc(fs.doc(db, "admins", current.uid));
        isAdmin = adminDoc.exists();
      } catch (_) { isAdmin = false; }

      if (isAdmin) {
        $("[data-admin-queue]").hidden = false;
        $("[data-admin-login]").hidden = true;
        $("[data-human]").hidden = true;
        $("[data-new-chat]").hidden = true;
        form.hidden = true;
        setStatus("관리자로 로그인했어요. 문의함에서 방문자에게 답변할 수 있어요.");
      } else {
        if (stopQueue) { stopQueue(); stopQueue = null; }
        adminArea.classList.remove("show");
        selectedOwner = null;
        $("[data-admin-queue]").hidden = true;
        $("[data-admin-login]").hidden = false;
        $("[data-human]").hidden = false;
        $("[data-new-chat]").hidden = false;
        form.hidden = false;
        conversationOwner = current.uid;
        listenConversation(conversationOwner);
        if (aiModel) setStatus("AI 비서가 준비됐어요. 무엇이든 물어보세요!");
      }
    });
  } catch (error) {
    console.error("ERICA LIFE AI assistant init failed", error);
    setStatus("채팅 초기화에 실패했어요. Firebase 설정을 확인해 주세요.");
  }
})();
