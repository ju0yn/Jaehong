// ERICA LIFE AI 비서 도우미
//  1) 마크다운·수식·코드 블록을 안전하게 그리기 (AI 답변은 HTML로 바로 넣지 않고, 먼저 모두 이스케이프한 뒤 허용한 모양만 만들어요)
//  2) '내 기록 참고': 이 브라우저에 저장된 시간표·학점·공부 기록을 AI에게 보낼 요약으로 만들기
//  3) AI가 제안한 사이트 기능(시간표 추가, 알람, 목표, 학점, 페이지 이동)을 사용자가 확인하면 실행하기
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const read = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch (e) { return fallback; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  // =====================================================================
  // 1) 마크다운
  // =====================================================================
  function inline(text, keep) {
    // text는 이미 이스케이프된 상태
    return text
      .replace(/`([^`\n]+)`/g, (_, c) => keep(`<code>${c}</code>`))
      .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => keep(`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`))
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,!?])/g, (_, pre, u) => pre + keep(`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`))
      .replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/__([^_\n]+?)__/g, "<strong>$1</strong>")
      .replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/(^|[\s(])_([^_\n]+?)_(?=[\s).,!?]|$)/g, "$1<em>$2</em>")
      .replace(/~~([^~\n]+?)~~/g, "<del>$1</del>");
  }

  function renderMarkdown(src) {
    const stash = [];
    const keep = (html) => `\u0000${stash.push(html) - 1}\u0000`;
    let s = String(src || "").replace(/\r\n?/g, "\n");

    // 코드 블록 ```lang ... ``` (답변이 아직 쓰이는 중이라 닫히지 않았어도 코드로 보여 줘요)
    s = s.replace(/```([^\s`]*)[^\n]*\n([\s\S]*?)(?:```|$(?![\s\S]))/g, (_, lang, code) =>
      "\n" + keep(`<div class="ai-code"><div class="ai-code-head"><span>${esc(lang || "코드")}</span><button type="button" data-copy-code>복사</button></div><pre><code>${esc(code.replace(/\n$/, ""))}</code></pre></div>`) + "\n");
    // 수식: $$...$$, \[...\] (가운데 정렬), $...$, \(...\) (글 사이)
    s = s.replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g, (_, a, b) => keep(`<span class="ai-math" data-display="1">${esc(a || b)}</span>`));
    s = s.replace(/\\\(([\s\S]+?)\\\)|\$(?=[^\s$\d])([^$\n]{0,200}?[^\s$\\])\$(?!\d)/g, (m, a, b) => keep(`<span class="ai-math">${esc(a || b)}</span>`));

    s = esc(s);
    const lines = s.split("\n");
    const out = [];
    let para = [];
    let list = null;   // { type: 'ul'|'ol', items: [] }
    const flushPara = () => { if (para.length) { out.push(`<p>${para.map((l) => inline(l, keep)).join("<br>")}</p>`); para = []; } };
    const flushList = () => {
      if (!list) return;
      out.push(`<${list.type}${list.start > 1 ? ` start="${list.start}"` : ""}>${list.items.map((i) => `<li>${inline(i, keep)}</li>`).join("")}</${list.type}>`);
      list = null;
    };
    const flush = () => { flushPara(); flushList(); };
    const cells = (row) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const t = line.trim();
      if (/^\u0000\d+\u0000$/.test(t)) { flush(); out.push(t); continue; }
      if (!t) { flush(); continue; }
      let m;
      if ((m = t.match(/^(#{1,6})\s+(.*)$/))) { flush(); const lv = Math.min(4, m[1].length + 1); out.push(`<h${lv}>${inline(m[2], keep)}</h${lv}>`); continue; }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { flush(); out.push("<hr>"); continue; }
      if (t.startsWith("&gt;")) { flush(); out.push(`<blockquote>${inline(t.replace(/^&gt;\s?/, ""), keep)}</blockquote>`); continue; }
      // 표: | a | b | 다음 줄이 |---|---|
      if (t.startsWith("|") && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1].trim())) {
        flush();
        const head = cells(t);
        const rows = [];
        i += 2;
        while (i < lines.length && lines[i].trim().startsWith("|")) { rows.push(cells(lines[i])); i++; }
        i--;
        out.push(`<div class="ai-table"><table><thead><tr>${head.map((h) => `<th>${inline(h, keep)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c, keep)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
        continue;
      }
      if ((m = t.match(/^([-*+•])\s+(.*)$/))) {
        flushPara();
        if (!list || list.type !== "ul") { flushList(); list = { type: "ul", items: [] }; }
        list.items.push(m[2]);
        continue;
      }
      if ((m = t.match(/^(\d{1,3})[.)]\s+(.*)$/))) {
        flushPara();
        if (!list || list.type !== "ol") { flushList(); list = { type: "ol", items: [], start: Number(m[1]) }; }
        list.items.push(m[2]);
        continue;
      }
      // 목록 항목 아래 들여쓴 줄은 그 항목에 이어 붙여요
      if (list && /^\s{2,}/.test(line)) { list.items[list.items.length - 1] += "<br>" + t; continue; }
      flushList();
      para.push(t);
    }
    flush();
    let html = out.join("");
    // 자리표시를 실제 HTML로 (여러 겹일 수 있어서 반복)
    for (let k = 0; k < 3 && html.includes("\u0000"); k++) html = html.replace(/\u0000(\d+)\u0000/g, (_, n) => stash[Number(n)]);
    return html;
  }

  // 수식은 필요할 때만 KaTeX를 불러와서 그려요
  let katexLoading = null;
  function loadKatex() {
    if (window.katex) return Promise.resolve(window.katex);
    if (katexLoading) return katexLoading;
    katexLoading = new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css";
      document.head.appendChild(css);
      const js = document.createElement("script");
      js.src = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js";
      js.onload = () => resolve(window.katex);
      js.onerror = reject;
      document.head.appendChild(js);
    });
    return katexLoading;
  }
  function renderMath(root) {
    const spans = root.querySelectorAll(".ai-math:not([data-done])");
    if (!spans.length) return;
    loadKatex().then((katex) => spans.forEach((el) => {
      try {
        katex.render(el.textContent, el, { displayMode: el.dataset.display === "1", throwOnError: false, strict: "ignore" });
        el.dataset.done = "1";
      } catch (e) { /* 그리지 못하면 글자 그대로 */ }
    })).catch(() => { /* 인터넷이 막히면 글자 그대로 */ });
  }

  // 읽어 주기·복사용: 마크다운 기호 없애기
  function plainText(md) {
    return String(md || "")
      .replace(/```[\s\S]*?```/g, " (코드는 화면을 봐 주세요) ")
      .replace(/\$\$?([^$]+)\$\$?/g, "$1")
      .replace(/[#*_`>|~]/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\n{2,}/g, "\n");
  }

  // =====================================================================
  // 2) 내 기록 (이 브라우저에 저장된 것만, 질문할 때 같이 보내요)
  // =====================================================================
  const DAYS = ["월", "화", "수", "목", "금", "토"];
  const POINTS = { "A+": 4.5, "A0": 4.0, "B+": 3.5, "B0": 3.0, "C+": 2.5, "C0": 2.0, "D+": 1.5, "D0": 1.0, "F": 0 };
  const hm = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간 ${m % 60}분`; };

  function personalContext() {
    const out = [];
    // 시간표
    const tt = read("ericaTimetable", []);
    if (Array.isArray(tt) && tt.length) {
      out.push("· 시간표 (" + tt.length + "과목)");
      tt.slice(0, 20).forEach((c) => {
        const slots = Array.isArray(c.slots) ? c.slots : [{ days: c.days || [], start: c.start, end: c.end, room: c.room }];
        const when = slots.map((s) => `${(s.days || []).map((d) => DAYS[d]).join("·")} ${s.start}~${s.end}${s.room ? " @" + s.room : ""}`).join(", ");
        out.push(`  - ${c.name}${c.prof ? "(" + c.prof + ")" : ""} ${c.credit ?? ""}학점: ${when}`);
      });
    } else out.push("· 시간표: 아직 없음");
    // 학점
    const gr = read("ericaGrades", null);
    if (gr && Array.isArray(gr.semesters)) {
      let sum = 0, cr = 0, msum = 0, mcr = 0, earned = 0;
      const sems = [];
      gr.semesters.forEach((s) => {
        let ss = 0, sc = 0;
        const rows = (s.rows || []).filter((r) => r.name || r.grade);
        rows.forEach((r) => {
          const c = Number(r.credit) || 0;
          if (r.grade in POINTS) { ss += POINTS[r.grade] * c; sc += c; sum += POINTS[r.grade] * c; cr += c; if (r.major) { msum += POINTS[r.grade] * c; mcr += c; } }
          if ((r.grade in POINTS && r.grade !== "F") || r.grade === "P") earned += c;
        });
        if (rows.length) sems.push(`  - ${s.name}: ${rows.map((r) => `${r.name || "과목"}(${r.credit}학점 ${r.grade || "미정"}${r.major ? ",전공" : ""})`).join(", ")}${sc ? ` → 학기 평점 ${(ss / sc).toFixed(2)}` : ""}`);
      });
      if (sems.length) {
        out.push(`· 학점: 전체 평점 ${cr ? (sum / cr).toFixed(2) : "-"}/4.5, 전공 평점 ${mcr ? (msum / mcr).toFixed(2) : "-"}, 이수 ${earned}학점${gr.goal ? `, 목표 평점 ${gr.goal}` : ""}`);
        out.push(...sems.slice(-8));
      }
    }
    // 공부 기록
    const recs = read("erica-study-records", []);
    if (Array.isArray(recs) && recs.length) {
      const day = (d) => new Date(d).toDateString();
      const today = new Date();
      const week = [];
      for (let k = 6; k >= 0; k--) {
        const d = new Date(today); d.setDate(d.getDate() - k);
        const ms = recs.filter((r) => day(r.date) === d.toDateString()).reduce((a, r) => a + r.ms, 0);
        week.push(`${k === 0 ? "오늘" : ["일", "월", "화", "수", "목", "금", "토"][d.getDay()]} ${hm(ms)}`);
      }
      const by = {};
      recs.forEach((r) => (by[r.subject] = (by[r.subject] || 0) + r.ms));
      const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s, ms]) => `${s} ${hm(ms)}`);
      out.push(`· 공부 기록: 최근 7일 [${week.join(", ")}], 과목별 누적 [${top.join(", ")}], 오늘 목표 ${localStorage.getItem("erica-study-goal") || 120}분`);
    } else out.push("· 공부 기록: 아직 없음");
    const run = read("erica-study-running", null);
    if (run && run.subject) out.push(`· 지금 타이머: ${run.subject} ${run.startedAt ? "재는 중" : "일시정지"}`);
    const alarms = read("erica-study-alarms", []);
    if (Array.isArray(alarms) && alarms.length) out.push(`· 공부 알람: ${alarms.map((a) => (a.type === "after" ? `공부 ${a.min}분 뒤` : `${a.time}${a.repeat ? "(매일)" : ""}`) + (a.on ? "" : "(꺼짐)")).join(", ")}`);
    const favs = read("erica-food-favs", []);
    if (Array.isArray(favs) && favs.length) out.push(`· 맛집 즐겨찾기: ${favs.join(", ")}`);
    return out.join("\n").slice(0, 6000);
  }

  // 맛집 목록 (맛집 질문일 때만): food-data.js를 읽어서 짧게 요약
  let foodCache = null;
  async function foodContext() {
    try {
      if (!foodCache) {
        if (typeof restaurants !== "undefined") foodCache = restaurants;   // 맛집 페이지라면 이미 있어요
        else {
          const code = await (await fetch("js/food-data.js?v=20261202d")).text();
          foodCache = new Function(code + "\n;return restaurants;")();
        }
      }
      return foodCache.map((r) => `${r.name}|${r.category}|${r.menu} ${r.price}원|${r.address.replace(/^경기 안산시 (상록구|단원구) /, "")}${r.hours ? "|" + r.hours : ""}|${r.desc || ""}`).join("\n").slice(0, 7000);
    } catch (e) { return ""; }
  }

  // =====================================================================
  // 3) AI가 쓸 수 있는 사이트 기능 (Gemini 함수 호출)
  // =====================================================================
  const PAGES = { index: "메인", study: "공부 타이머", timetable: "시간표", grade: "학점 계산기", food: "맛집", community: "커뮤니티", game: "미니게임", about: "캠퍼스 소개", ai: "AI 비서" };
  const GRADES = ["A+", "A0", "B+", "B0", "C+", "C0", "D+", "D0", "F", "P", "NP", "미정"];
  const TT_COLORS = ["#0e4a84", "#2563eb", "#0ea5e9", "#0891b2", "#0d9488", "#059669", "#65a30d", "#ca8a04", "#d97706", "#ea580c", "#dc2626", "#e11d48", "#db2777", "#c026d3", "#7c3aed", "#4f46e5", "#92400e", "#475569"];

  function declarations(Schema) {
    return [
      {
        name: "open_page",
        description: "ERICA LIFE 사이트의 다른 페이지로 이동하는 버튼을 보여 준다. 사용자가 어떤 기능을 쓰고 싶어하거나 가 보고 싶어할 때.",
        parameters: Schema.object({ properties: { page: Schema.enumString({ enum: Object.keys(PAGES), description: "이동할 페이지" }) } }),
      },
      {
        name: "add_timetable_class",
        description: "사용자의 시간표(이 브라우저 저장)에 수업 하나를 추가한다. 사용자가 시간표에 넣어 달라고 하거나 시간표 사진을 주며 등록해 달라고 할 때만. 수업이 여러 개면 여러 번 호출한다.",
        parameters: Schema.object({
          properties: {
            name: Schema.string({ description: "과목명" }),
            prof: Schema.string({ description: "교수님 이름" }),
            credit: Schema.integer({ description: "학점 (0~6)" }),
            room: Schema.string({ description: "강의실" }),
            slots: Schema.array({
              description: "수업 시간 묶음. 요일마다 시간이 다르면 여러 개",
              items: Schema.object({ properties: {
                days: Schema.array({ items: Schema.enumString({ enum: DAYS }) }),
                start: Schema.string({ description: "시작 시각 HH:MM (24시간, 08:00~23:00)" }),
                end: Schema.string({ description: "끝 시각 HH:MM (24시간)" }),
              } }),
            }),
          },
          optionalProperties: ["prof", "credit", "room"],
        }),
      },
      {
        name: "add_study_alarm",
        description: "공부 탭 알람을 추가한다. type=after: 공부 타이머가 minutes분이 되면 울림. type=at: 정한 시각 time(HH:MM)에 울림, repeat=true면 매일.",
        parameters: Schema.object({
          properties: {
            type: Schema.enumString({ enum: ["after", "at"] }),
            minutes: Schema.integer({ description: "type=after일 때 분 (1~720)" }),
            time: Schema.string({ description: "type=at일 때 HH:MM (24시간)" }),
            repeat: Schema.boolean({ description: "type=at일 때 매일 반복 여부" }),
          },
          optionalProperties: ["minutes", "time", "repeat"],
        }),
      },
      {
        name: "set_study_goal",
        description: "공부 탭의 하루 공부 목표 시간(분)을 바꾼다.",
        parameters: Schema.object({ properties: { minutes: Schema.integer({ description: "10~1440분" }) } }),
      },
      {
        name: "add_grade_course",
        description: "학점 계산기에 과목 성적을 추가한다. 사용자가 성적을 넣어 달라고 할 때만.",
        parameters: Schema.object({
          properties: {
            semester: Schema.string({ description: "학기 이름. 예: 1학년 1학기" }),
            name: Schema.string({ description: "과목명" }),
            credit: Schema.integer({ description: "학점 (0~6)" }),
            grade: Schema.enumString({ enum: GRADES, description: "성적. 모르면 미정" }),
            major: Schema.boolean({ description: "전공 과목 여부" }),
          },
          optionalProperties: ["credit", "grade", "major"],
        }),
      },
    ];
  }

  const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/;
  const fixTime = (t) => { const m = String(t || "").trim().match(TIME); return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null; };

  // 실행하기 전에 확인 카드에 보여 줄 설명 (잘못된 값이면 error)
  function describe(call) {
    const a = call.args || {};
    switch (call.name) {
      case "open_page":
        return PAGES[a.page] ? { icon: "📍", title: `${PAGES[a.page]} 페이지로 이동`, button: "이동" } : { error: "모르는 페이지예요" };
      case "add_timetable_class": {
        const slots = (a.slots || []).map((s) => ({ days: (s.days || []).filter((d) => DAYS.includes(d)), start: fixTime(s.start), end: fixTime(s.end) }));
        if (!a.name || !slots.length || slots.some((s) => !s.days.length || !s.start || !s.end || s.start >= s.end || s.start < "08:00" || s.end > "23:00"))
          return { error: `'${a.name || "수업"}' 시간 정보가 이상해서 넣지 못해요` };
        return { icon: "🗓️", title: `시간표에 '${a.name}' 추가`, detail: slots.map((s) => `${s.days.join("·")} ${s.start}~${s.end}`).join(", ") + `${a.room ? " · " + a.room : ""}${a.prof ? " · " + a.prof : ""}${a.credit != null ? " · " + a.credit + "학점" : ""}`, button: "추가" };
      }
      case "add_study_alarm":
        if (a.type === "after") return a.minutes >= 1 && a.minutes <= 720 ? { icon: "⏰", title: `공부 ${a.minutes}분 뒤 알람`, button: "추가" } : { error: "알람 시간이 이상해요" };
        return fixTime(a.time) ? { icon: "⏰", title: `${fixTime(a.time)} 알람${a.repeat ? " (매일)" : ""}`, button: "추가" } : { error: "알람 시각이 이상해요" };
      case "set_study_goal":
        return a.minutes >= 10 && a.minutes <= 1440 ? { icon: "🎯", title: `하루 공부 목표를 ${a.minutes}분으로`, button: "바꾸기" } : { error: "목표 시간이 이상해요" };
      case "add_grade_course":
        return a.name ? { icon: "🧮", title: `학점 계산기에 '${a.name}' 추가`, detail: `${a.semester || "현재 학기"} · ${a.credit ?? 3}학점 · ${a.grade || "미정"}${a.major ? " · 전공" : ""}`, button: "추가" } : { error: "과목명이 없어요" };
      default:
        return { error: "모르는 기능이에요" };
    }
  }

  // 확인을 누르면 실행. 결과 { ok, msg, page }
  function run(call) {
    const a = call.args || {};
    const here = (location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";
    switch (call.name) {
      case "open_page":
        location.href = a.page + ".html";
        return { ok: true, msg: "이동해요" };
      case "add_timetable_class": {
        const list = read("ericaTimetable", []);
        const used = new Set(list.map((c) => c.color));
        const slots = (a.slots || []).map((s) => ({ days: s.days.filter((d) => DAYS.includes(d)).map((d) => DAYS.indexOf(d)).sort((x, y) => x - y), start: fixTime(s.start), end: fixTime(s.end), room: String(a.room || "").slice(0, 20) }));
        list.push({ id: Date.now(), name: String(a.name).slice(0, 30), prof: String(a.prof || "").slice(0, 20), credit: Math.min(6, Math.max(0, Number(a.credit ?? 3) || 0)), color: TT_COLORS.find((c) => !used.has(c)) || TT_COLORS[list.length % TT_COLORS.length], slots });
        write("ericaTimetable", list);
        return { ok: true, msg: "시간표에 넣었어요", page: "timetable", reload: here === "timetable" };
      }
      case "add_study_alarm": {
        const list = read("erica-study-alarms", []);
        const id = Date.now().toString(36);
        if (a.type === "after") list.push({ id, type: "after", min: Math.round(a.minutes), on: true });
        else list.push({ id, type: "at", time: fixTime(a.time), repeat: !!a.repeat, on: true });
        write("erica-study-alarms", list);
        return { ok: true, msg: "알람을 맞췄어요 (공부 탭을 열어 두면 울려요)", page: "study", reload: here === "study" };
      }
      case "set_study_goal":
        localStorage.setItem("erica-study-goal", String(Math.round(a.minutes)));
        return { ok: true, msg: "목표를 바꿨어요", page: "study", reload: here === "study" };
      case "add_grade_course": {
        const d = read("ericaGrades", null) || { semesters: [] };
        if (!Array.isArray(d.semesters)) d.semesters = [];
        const nid = () => Date.now() * 100 + Math.floor(Math.random() * 100);
        const name = String(a.semester || "").trim();
        let sem = name ? d.semesters.find((s) => s.name === name) || d.semesters.find((s) => s.name.replace(/\s/g, "") === name.replace(/\s/g, "")) : d.semesters[d.semesters.length - 1];
        if (!sem) { sem = { id: nid(), name: (name || "새 학기").slice(0, 20), rows: [] }; d.semesters.push(sem); }
        // 빈 줄이 있으면 그 자리에 채워요
        const row = { id: nid(), name: String(a.name).slice(0, 30), credit: Math.min(6, Math.max(0, Number(a.credit ?? 3) || 0)), grade: a.grade && a.grade !== "미정" ? a.grade : "", major: !!a.major };
        const blank = sem.rows.findIndex((r) => !r.name && !r.grade);
        if (blank >= 0) sem.rows[blank] = row; else sem.rows.push(row);
        write("ericaGrades", d);
        return { ok: true, msg: "학점 계산기에 넣었어요", page: "grade", reload: here === "grade" };
      }
      default:
        return { ok: false, msg: "실행하지 못했어요" };
    }
  }

  window.EricaAI = { esc, renderMarkdown, renderMath, plainText, personalContext, foodContext, declarations, describe, run, PAGES };
})();
