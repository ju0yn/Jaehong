// ---------- 학점 계산기 ----------
// 성적은 이 브라우저(localStorage)에 저장돼요.

const GR_KEY = "ericaGrades";
const POINTS = { "A+": 4.5, "A0": 4.0, "B+": 3.5, "B0": 3.0, "C+": 2.5, "C0": 2.0, "D+": 1.5, "D0": 1.0, "F": 0 };
const GRADES = [...Object.keys(POINTS), "P", "NP"];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let data = load();
let current = data.semesters[0].id;

function blankRow() { return { id: Date.now() + Math.random(), name: "", credit: 3, grade: "A+", major: false }; }
function blankSemester(name) { return { id: Date.now() + Math.random(), name, rows: [blankRow(), blankRow(), blankRow()] }; }

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(GR_KEY));
    if (d && d.semesters && d.semesters.length) return d;
  } catch (e) { /* 처음이거나 깨진 데이터 */ }
  return { semesters: [blankSemester("1학년 1학기")] };
}
function save() {
  try { localStorage.setItem(GR_KEY, JSON.stringify(data)); } catch (e) { /* 저장 공간이 없으면 무시 */ }
}

// 평점 계산: P/NP는 평점에서 빼고, P와 F 이외 성적은 이수 학점에 넣어요
function calc(rows) {
  let sum = 0, gpaCredits = 0, earned = 0;
  rows.forEach((r) => {
    const cr = Number(r.credit) || 0;
    if (!r.name.trim() && !cr) return;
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

const sem = () => data.semesters.find((s) => s.id === current);

function renderTabs() {
  $("grTabs").innerHTML = data.semesters.map((s) =>
    `<button class="${s.id === current ? "on" : ""}" data-id="${s.id}">${esc(s.name)}</button>`).join("")
    + `<button class="add" id="grAddSem">➕ 학기 추가</button>`;
}

function renderRows() {
  $("grRows").innerHTML = sem().rows.map((r) => `
    <tr data-id="${r.id}">
      <td><input data-k="name" value="${esc(r.name)}" placeholder="과목명" maxlength="30"></td>
      <td class="c-credit"><input data-k="credit" type="number" min="0" max="6" step="0.5" value="${r.credit}"></td>
      <td class="c-grade"><select data-k="grade">${GRADES.map((g) => `<option${g === r.grade ? " selected" : ""}>${g}</option>`).join("")}</select></td>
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
  $("grSemGpa").innerHTML = `이번 학기 평점 <b>${fmt(now.gpa)}</b> · ${now.earned}학점`;
  renderChart();
  renderDist();
  if (typeof renderGoal === "function") renderGoal();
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
    if (!r.name.trim() || !cr || r.grade === "NP") return;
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

$("grRows").addEventListener("click", (e) => {
  if (!e.target.classList.contains("del")) return;
  const id = e.target.closest("tr").dataset.id;
  sem().rows = sem().rows.filter((r) => String(r.id) !== id);
  save();
  renderRows();
  renderStats();
});

$("grAddRow").addEventListener("click", () => {
  sem().rows.push(blankRow());
  save();
  renderRows();
  const inputs = $("grRows").querySelectorAll('input[data-k="name"]');
  inputs[inputs.length - 1].focus();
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
    current = Number(b.dataset.id);
  }
  save();
  // 목표 평점에 필요한 남은 학기 평균
function renderGoal() {
  const goal = Number($("grGoal").value);
  const left = Number($("grLeft").value);
  const out = $("grGoalOut");
  if (!goal || !left) { out.textContent = ""; return; }
  const all = calc(data.semesters.flatMap((s) => s.rows));
  const need = (goal * (all.gpaCredits + left) - (all.gpa || 0) * all.gpaCredits) / left;
  if (need > 4.5) out.innerHTML = `😢 남은 ${left}학점을 모두 A+로 받아도 <b>${goal.toFixed(2)}</b>은 어려워요. 목표를 조금 낮춰 볼까요?`;
  else if (need <= 0) out.innerHTML = `🎉 이미 목표를 넘었어요! 지금 페이스만 유지하면 돼요.`;
  else out.innerHTML = `남은 ${left}학점 동안 평균 <b style="color:var(--blue)">${need.toFixed(2)}</b> 이상을 받으면 목표 <b>${goal.toFixed(2)}</b> 달성!`;
}
["grGoal", "grLeft"].forEach((id) => $(id).addEventListener("input", renderGoal));

renderAll();
});

// 학기 탭을 두 번 누르면 이름 바꾸기 (예: 계절학기)
$("grTabs").addEventListener("dblclick", (e) => {
  const b = e.target.closest("button");
  if (!b || b.id === "grAddSem") return;
  const s = data.semesters.find((x) => String(x.id) === b.dataset.id);
  const name = prompt("학기 이름을 바꿔요", s.name);
  if (!name || !name.trim()) return;
  s.name = name.trim().slice(0, 20);
  save();
  renderAll();
});

$("grDelSem").addEventListener("click", () => {
  if (data.semesters.length === 1) { alert("학기가 하나뿐이라 지울 수 없어요."); return; }
  if (!confirm(`'${sem().name}' 성적을 모두 지울까요?`)) return;
  data.semesters = data.semesters.filter((s) => s.id !== current);
  current = data.semesters[data.semesters.length - 1].id;
  save();
  // 목표 평점에 필요한 남은 학기 평균
function renderGoal() {
  const goal = Number($("grGoal").value);
  const left = Number($("grLeft").value);
  const out = $("grGoalOut");
  if (!goal || !left) { out.textContent = ""; return; }
  const all = calc(data.semesters.flatMap((s) => s.rows));
  const need = (goal * (all.gpaCredits + left) - (all.gpa || 0) * all.gpaCredits) / left;
  if (need > 4.5) out.innerHTML = `😢 남은 ${left}학점을 모두 A+로 받아도 <b>${goal.toFixed(2)}</b>은 어려워요. 목표를 조금 낮춰 볼까요?`;
  else if (need <= 0) out.innerHTML = `🎉 이미 목표를 넘었어요! 지금 페이스만 유지하면 돼요.`;
  else out.innerHTML = `남은 ${left}학점 동안 평균 <b style="color:var(--blue)">${need.toFixed(2)}</b> 이상을 받으면 목표 <b>${goal.toFixed(2)}</b> 달성!`;
}
["grGoal", "grLeft"].forEach((id) => $(id).addEventListener("input", renderGoal));

renderAll();
});

// 목표 평점에 필요한 남은 학기 평균
function renderGoal() {
  const goal = Number($("grGoal").value);
  const left = Number($("grLeft").value);
  const out = $("grGoalOut");
  if (!goal || !left) { out.textContent = ""; return; }
  const all = calc(data.semesters.flatMap((s) => s.rows));
  const need = (goal * (all.gpaCredits + left) - (all.gpa || 0) * all.gpaCredits) / left;
  if (need > 4.5) out.innerHTML = `😢 남은 ${left}학점을 모두 A+로 받아도 <b>${goal.toFixed(2)}</b>은 어려워요. 목표를 조금 낮춰 볼까요?`;
  else if (need <= 0) out.innerHTML = `🎉 이미 목표를 넘었어요! 지금 페이스만 유지하면 돼요.`;
  else out.innerHTML = `남은 ${left}학점 동안 평균 <b style="color:var(--blue)">${need.toFixed(2)}</b> 이상을 받으면 목표 <b>${goal.toFixed(2)}</b> 달성!`;
}
["grGoal", "grLeft"].forEach((id) => $(id).addEventListener("input", renderGoal));

renderAll();
