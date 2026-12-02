// ---------- 시간표 ----------
// 수업 목록은 이 브라우저(localStorage)에 저장돼요.

const TT_KEY = "ericaTimetable";
const DAYS = ["월", "화", "수", "목", "금", "토"];
const COLORS = ["#0e4a84", "#2563eb", "#0891b2", "#059669", "#65a30d", "#d97706", "#dc2626", "#db2777", "#7c3aed", "#475569"];
const START_HOUR = 9;   // 시간표 맨 위
const END_HOUR = 21;    // 시간표 맨 아래

let classes = load();
let pickedColor = COLORS[0];

function load() {
  try { return JSON.parse(localStorage.getItem(TT_KEY)) || []; } catch (e) { return []; }
}
function save() {
  try { localStorage.setItem(TT_KEY, JSON.stringify(classes)); } catch (e) { /* 저장 공간이 없으면 무시 */ }
}

// "09:30" → 570 (분)
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const $ = (id) => document.getElementById(id);

// 요일 버튼과 색상 버튼 만들기
$("ttDays").innerHTML = DAYS.map((d, i) =>
  `<label><input type="checkbox" value="${i}"><span>${d}</span></label>`).join("");
$("ttColors").innerHTML = COLORS.map((c) =>
  `<button type="button" style="background:${c}" data-color="${c}" aria-label="색상 ${c}"></button>`).join("");
$("ttColors").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  pickedColor = b.dataset.color;
  paintColorButtons();
});
function paintColorButtons() {
  document.querySelectorAll("#ttColors button").forEach((b) => b.classList.toggle("on", b.dataset.color === pickedColor));
}

function readForm() {
  const days = [...document.querySelectorAll("#ttDays input:checked")].map((i) => Number(i.value));
  return {
    name: $("ttName").value.trim(),
    days,
    start: $("ttStart").value,
    end: $("ttEnd").value,
    room: $("ttRoom").value.trim(),
    prof: $("ttProf").value.trim(),
    credit: Number($("ttCredit").value) || 0,
    color: pickedColor,
  };
}

function check(c) {
  if (!c.name) return "과목명을 입력해 주세요.";
  if (!c.days.length) return "요일을 하나 이상 골라 주세요.";
  if (!c.start || !c.end) return "시간을 입력해 주세요.";
  if (toMin(c.end) <= toMin(c.start)) return "끝 시간이 시작 시간보다 늦어야 해요.";
  if (toMin(c.start) < START_HOUR * 60 || toMin(c.end) > END_HOUR * 60) return `${START_HOUR}시~${END_HOUR}시 사이 수업만 넣을 수 있어요.`;
  return "";
}

function resetForm() {
  $("ttName").value = "";
  $("ttRoom").value = "";
  $("ttProf").value = "";
  document.querySelectorAll("#ttDays input").forEach((i) => (i.checked = false));
  pickedColor = COLORS[classes.length % COLORS.length];
  paintColorButtons();
}

$("ttSave").addEventListener("click", () => {
  const c = readForm();
  const err = check(c);
  $("ttMsg").textContent = err;
  if (err) return;
  classes.push({ id: Date.now(), ...c });
  save();
  resetForm();
  render();
});

function render() {
  const showDays = DAYS.slice(0, 5);
  const hours = END_HOUR - START_HOUR;
  const grid = $("ttGrid");
  grid.style.gridTemplateColumns = `44px repeat(${showDays.length}, minmax(90px, 1fr))`;

  let html = `<div></div>` + showDays.map((d) => `<div class="tt-head">${d}</div>`).join("");
  html += `<div class="tt-times">` +
    Array.from({ length: hours }, (_, i) => `<div>${START_HOUR + i}</div>`).join("") + `</div>`;

  showDays.forEach((_, di) => {
    html += `<div class="tt-col" style="height:calc(var(--hour) * ${hours})">`;
    classes.filter((c) => c.days.includes(di)).forEach((c) => {
      const top = (toMin(c.start) - START_HOUR * 60) / 60;
      const len = (toMin(c.end) - toMin(c.start)) / 60;
      html += `<button class="tt-block" data-id="${c.id}"
        style="top:calc(var(--hour) * ${top});height:calc(var(--hour) * ${len});background:${c.color}">
        <b>${esc(c.name)}</b>${esc(c.room)}<br><small>${c.start}~${c.end}</small></button>`;
    });
    html += `</div>`;
  });
  grid.innerHTML = html;
}

resetForm();
render();
