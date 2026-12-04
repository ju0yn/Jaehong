// ---------- 학점 계산기 ----------
// 성적은 이 브라우저(localStorage)에 저장돼요.

const GR_KEY = "ericaGrades";
const POINTS = { "A+": 4.5, "A0": 4.0, "B+": 3.5, "B0": 3.0, "C+": 2.5, "C0": 2.0, "D+": 1.5, "D0": 1.0, "F": 0 };
const GRADES = ["", ...Object.keys(POINTS), "P", "NP"];   // "" = 성적 미정 (계산에서 빠짐)

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// 겹치지 않는 정수 ID (같은 밀리초에 여러 개 만들어도 안전)
let seq = 0;
const uid = () => Date.now() * 100 + (seq++ % 100);

let data = load();
let current = data.semesters[0].id;

function blankRow() { return { id: uid(), name: "", credit: 3, grade: "", major: false }; }
function blankSemester(name) { return { id: uid(), name, rows: [blankRow(), blankRow(), blankRow()] }; }

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(GR_KEY));
    if (d && Array.isArray(d.semesters) && d.semesters.length) return clean(d);
  } catch (e) { /* 처음이거나 깨진 데이터 */ }
  return { semesters: [blankSemester("1학년 1학기")] };
}
// 빠진 값은 기본값으로 채우고, 모르는 성적은 '미정'으로 (저장 데이터·백업 파일 공통)
function clean(d) {
  const out = {
    goal: d.goal,
    semesters: d.semesters.filter((s) => s && typeof s === "object").map((s, i) => ({
      id: s.id || uid(),
      name: String(s.name || `${Math.floor(i / 2) + 1}학년 ${(i % 2) + 1}학기`).slice(0, 20),
      rows: (Array.isArray(s.rows) ? s.rows : []).filter((r) => r && typeof r === "object").map((r) => ({
        id: r.id || uid(),
        name: String(r.name || "").slice(0, 30),
        credit: Math.min(6, Math.max(0, Number(r.credit) || 0)),
        grade: GRADES.includes(r.grade) ? r.grade : "",
        major: !!r.major,
      })),
    })),
  };
  if (!out.semesters.length) out.semesters.push(blankSemester("1학년 1학기"));
  return out;
}
function save() {
  try { localStorage.setItem(GR_KEY, JSON.stringify(data)); } catch (e) { /* 저장 공간이 없으면 무시 */ }
}

// 평점 계산: P/NP는 평점에서 빼고, P와 F 이외 성적은 이수 학점에 넣어요
// 과목명을 아직 안 쓴 빈 줄은 계산에서 빼요
function calc(rows) {
  let sum = 0, gpaCredits = 0, earned = 0;
  rows.forEach((r) => {
    const cr = Number(r.credit) || 0;
    if (!r.name.trim() || !cr) return;
    if (r.grade in POINTS) {
      sum += POINTS[r.grade] * cr;
      gpaCredits += cr;
      if (r.grade !== "F") earned += cr;
    } else if (r.grade === "P") {
      earned += cr;
    }
  });
  return { gpa: gpaCredits ? sum / gpaCredits : null, earned, gpaCredits };
}
const fmt = (g) => (g === null ? "-" : (Math.floor(g * 100) / 100).toFixed(2));

const sem = () => data.semesters.find((s) => String(s.id) === String(current));

function renderTabs() {
  $("grTabs").innerHTML = data.semesters.map((s) =>
    `<button class="${String(s.id) === String(current) ? "on" : ""}" data-id="${s.id}" aria-pressed="${String(s.id) === String(current)}">${esc(s.name)}</button>`).join("")
    + `<button class="add" id="grAddSem">➕ 학기 추가</button>`;
}

function renderRows() {
  $("grRows").innerHTML = sem().rows.map((r) => `
    <tr data-id="${r.id}">
      <td><input data-k="name" value="${esc(r.name)}" placeholder="과목명" maxlength="30" aria-label="과목명"></td>
      <td class="c-credit"><input data-k="credit" type="number" min="0" max="6" step="0.5" value="${r.credit}" aria-label="학점"></td>
      <td class="c-grade"><select data-k="grade" aria-label="성적">${GRADES.map((g) => `<option value="${g}"${g === r.grade ? " selected" : ""}>${g || "미정"}</option>`).join("")}</select></td>
      <td class="c-major"><input data-k="major" type="checkbox"${r.major ? " checked" : ""} aria-label="전공 과목"></td>
      <td class="c-del"><button class="del" aria-label="과목 지우기">✕</button></td>
    </tr>`).join("");
}

function renderStats() {
  const all = calc(data.semesters.flatMap((s) => s.rows));
  $("grAll").textContent = fmt(all.gpa);
  $("grCredits").textContent = all.earned;
  const major = calc(data.semesters.flatMap((s) => s.rows).filter((r) => r.major));
  $("grMajor").textContent = fmt(major.gpa);
  const now = calc(sem().rows);
  $("grSemGpa").innerHTML = now.gpa === null && !now.earned
    ? `<span style="color:var(--muted);font-weight:400">과목명과 성적을 넣으면 이번 학기 평점이 나와요</span>`
    : `이번 학기 평점 <b>${fmt(now.gpa)}</b> · ${now.earned}학점`;
  renderChart();
  renderDist();
  renderGoal();
}

// 학기별 평점 막대그래프
function renderChart() {
  const cols = data.semesters.map((s) => ({ name: s.name, gpa: calc(s.rows).gpa }));
  if (!cols.some((c) => c.gpa !== null)) {
    $("grChart").innerHTML = `<p class="empty" style="width:100%">성적을 넣으면 그래프가 그려져요.</p>`;
    return;
  }
  $("grChart").innerHTML = cols.map((c) => `
    <div class="col">
      <div class="bar-v" style="height:${c.gpa === null ? 0 : (c.gpa / 4.5) * 100}%">${c.gpa === null ? "" : `<em>${fmt(c.gpa)}</em>`}</div>
      <small>${esc(c.name.replace("학년 ", "-").replace("학기", ""))}</small>
    </div>`).join("");
}

// A·B·C·D·F·P 비율 (학점 수로 계산)
const DIST = [["A", "#0e4a84"], ["B", "#2563eb"], ["C", "#0891b2"], ["D", "#d97706"], ["F", "#dc2626"], ["P", "#94a3b8"]];
function renderDist() {
  const count = {};
  data.semesters.flatMap((s) => s.rows).forEach((r) => {
    const cr = Number(r.credit) || 0;
    if (!r.name.trim() || !cr || !r.grade || r.grade === "NP") return;
    const k = r.grade[0];
    count[k] = (count[k] || 0) + cr;
  });
  const total = Object.values(count).reduce((a, b) => a + b, 0);
  $("grDist").innerHTML = total ? DIST.filter(([k]) => count[k]).map(([k, color]) =>
    `<span style="width:${(count[k] / total) * 100}%;background:${color}" title="${k}: ${count[k]}학점">${Math.round((count[k] / total) * 100)}%</span>`).join("") : "";
  $("grLegend").innerHTML = total ? DIST.filter(([k]) => count[k]).map(([k, color]) =>
    `<span><i style="background:${color}"></i>${k} ${count[k]}학점</span>`).join("") : "과목명을 입력한 과목만 계산돼요.";
}

function renderAll() { renderTabs(); renderRows(); renderStats(); }

// 표 안에서 입력하면 바로 저장하고 평점 다시 계산
$("grRows").addEventListener("input", (e) => {
  const tr = e.target.closest("tr");
  const k = e.target.dataset.k;
  if (!tr || !k) return;
  const row = sem().rows.find((r) => String(r.id) === tr.dataset.id);
  row[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
  save();
  renderStats();
});

// 학점 칸은 입력을 마치면 0~6 사이, 0.5 단위로 맞춰요
$("grRows").addEventListener("change", (e) => {
  if (e.target.dataset.k !== "credit") return;
  let v = Math.round((Number(e.target.value) || 0) * 2) / 2;
  v = Math.min(6, Math.max(0, v));
  e.target.value = v;
  const tr = e.target.closest("tr");
  sem().rows.find((r) => String(r.id) === tr.dataset.id).credit = v;
  save();
  renderStats();
});

$("grRows").addEventListener("click", (e) => {
  if (!e.target.classList.contains("del")) return;
  const id = e.target.closest("tr").dataset.id;
  sem().rows = sem().rows.filter((r) => String(r.id) !== id);
  save();
  renderRows();
  renderStats();
});

function addRow() {
  sem().rows.push(blankRow());
  save();
  renderRows();
  const inputs = $("grRows").querySelectorAll('input[data-k="name"]');
  inputs[inputs.length - 1].focus();
}
$("grAddRow").addEventListener("click", addRow);

// 과목명 칸에서 Enter → 다음 줄로 (마지막 줄이면 새 줄 추가)
$("grRows").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.isComposing || e.target.dataset.k !== "name") return;
  e.preventDefault();
  const inputs = [...$("grRows").querySelectorAll('input[data-k="name"]')];
  const i = inputs.indexOf(e.target);
  if (i < inputs.length - 1) inputs[i + 1].focus();
  else addRow();
});

// 학기 탭: 누르면 이동, ➕로 다음 학기 추가
$("grTabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "grAddSem") {
    const n = data.semesters.length;            // 0 → 1학년 1학기, 1 → 1학년 2학기 …
    const name = `${Math.floor(n / 2) + 1}학년 ${(n % 2) + 1}학기`;
    const s = blankSemester(name);
    data.semesters.push(s);
    current = s.id;
  } else {
    current = b.dataset.id;
  }
  save();
  renderAll();
});

// 시간표에 넣은 수업을 이번 학기 과목으로 가져오기 (이미 있는 과목은 건너뜀)
let noteTimer;
function note(msg) {
  $("grNote").textContent = msg;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => ($("grNote").textContent = ""), 4000);
}
$("grFromTT").addEventListener("click", () => {
  let tt = [];
  try { tt = JSON.parse(localStorage.getItem("ericaTimetable")) || []; } catch (e) { /* 없으면 빈 목록 */ }
  if (!tt.length) { note("시간표에 수업이 없어요. 먼저 시간표 메뉴에서 수업을 넣어 주세요."); return; }
  const rows = sem().rows;
  const have = new Set(rows.map((r) => r.name.trim()).filter(Boolean));
  let added = 0;
  tt.forEach((c) => {
    if (have.has(c.name)) return;
    const empty = rows.find((r) => !r.name.trim());   // 빈 줄이 있으면 거기부터 채워요
    const target = empty || blankRow();
    if (!empty) rows.push(target);
    target.name = c.name;
    target.credit = c.credit;
    have.add(c.name);
    added++;
  });
  save();
  renderAll();
  note(added ? `시간표에서 ${added}과목을 가져왔어요. 성적만 골라 주세요!` : "시간표 과목이 이미 모두 들어 있어요.");
});

// 학기 이름 바꾸기 (예: 여름 계절학기)
$("grRenameSem").addEventListener("click", () => {
  const name = prompt("학기 이름을 바꿔요", sem().name);
  if (!name || !name.trim()) return;
  sem().name = name.trim().slice(0, 20);
  save();
  renderAll();
});

$("grDelSem").addEventListener("click", () => {
  if (data.semesters.length === 1) { alert("학기가 하나뿐이라 지울 수 없어요."); return; }
  if (!confirm(`'${sem().name}' 성적을 모두 지울까요?`)) return;
  data.semesters = data.semesters.filter((s) => String(s.id) !== String(current));
  current = data.semesters[data.semesters.length - 1].id;
  save();
  renderAll();
});

// 목표 평점에 필요한 남은 학기 평균
function renderGoal() {
  const goal = Number($("grGoal").value);
  const left = Number($("grLeft").value);
  const out = $("grGoalOut");
  if (!goal || !left) { out.textContent = ""; return; }
  if (goal > 4.5 || goal < 0) { out.textContent = "목표 평점은 0~4.5 사이로 넣어 주세요. (4.5 만점)"; return; }
  if (left < 1) { out.textContent = "앞으로 들을 학점은 1 이상으로 넣어 주세요."; return; }
  const all = calc(data.semesters.flatMap((s) => s.rows));
  const need = (goal * (all.gpaCredits + left) - (all.gpa || 0) * all.gpaCredits) / left;
  if (need > 4.5) out.innerHTML = `😢 남은 ${left}학점을 모두 A+로 받아도 <b>${goal.toFixed(2)}</b>은 어려워요. 목표를 조금 낮춰 볼까요?`;
  else if (need <= 0) out.innerHTML = `🎉 이미 목표를 넘었어요! 지금 페이스만 유지하면 돼요.`;
  else out.innerHTML = `남은 ${left}학점 동안 평균 <b style="color:var(--blue)">${need.toFixed(2)}</b> 이상을 받으면 목표 <b>${goal.toFixed(2)}</b> 달성!`;
}
// 백업 파일(JSON) 저장·불러오기, 전체 초기화
$("grExport").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = `ERICA_학점_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("grImport").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const d = JSON.parse(reader.result);
      const ok = d && Array.isArray(d.semesters) && d.semesters.length &&
        d.semesters.every((s) => s && s.name && Array.isArray(s.rows));
      if (!ok) throw new Error("형식이 달라요");
      if (!confirm("지금 성적을 백업 파일 내용으로 바꿀까요?")) return;
      data = clean(d);
      current = data.semesters[0].id;
      save();
      $("grGoal").value = (data.goal && data.goal.goal) || "";
      $("grLeft").value = (data.goal && data.goal.left) || "";
      renderAll();
      note("백업을 불러왔어요.");
    } catch (err) {
      alert("ERICA LIFE 학점 백업 파일이 아니에요.");
    } finally {
      e.target.value = "";
    }
  };
  reader.readAsText(file);
});
$("grReset").addEventListener("click", () => {
  if (!confirm("모든 학기 성적을 지우고 처음 상태로 돌릴까요? (되돌릴 수 없어요)")) return;
  data = { semesters: [blankSemester("1학년 1학기")] };
  current = data.semesters[0].id;
  save();
  $("grGoal").value = "";
  $("grLeft").value = "";
  renderAll();
});

// 목표 평점·남은 학점도 저장해 두기
if (data.goal) { $("grGoal").value = data.goal.goal || ""; $("grLeft").value = data.goal.left || ""; }
["grGoal", "grLeft"].forEach((id) => $(id).addEventListener("input", () => {
  data.goal = { goal: $("grGoal").value, left: $("grLeft").value };
  save();
  renderGoal();
}));

renderAll();
