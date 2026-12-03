// ---------- 시간표 ----------
// 수업 목록은 이 브라우저(localStorage)에 저장돼요.

const TT_KEY = "ericaTimetable";
const DAYS = ["월", "화", "수", "목", "금", "토"];
// 진한 색 18개 + 파스텔 6개
const COLOR_LIST = [
  ["#0e4a84", "한양 블루"], ["#2563eb", "파랑"], ["#0ea5e9", "하늘"], ["#0891b2", "청록"], ["#0d9488", "틸"], ["#059669", "초록"],
  ["#65a30d", "연두"], ["#ca8a04", "머스터드"], ["#d97706", "주황"], ["#ea580c", "귤색"], ["#dc2626", "빨강"], ["#e11d48", "장미"],
  ["#db2777", "분홍"], ["#c026d3", "자홍"], ["#7c3aed", "보라"], ["#4f46e5", "남색"], ["#92400e", "갈색"], ["#475569", "회색"],
  ["#fda4af", "파스텔 핑크"], ["#fcd34d", "파스텔 노랑"], ["#86efac", "파스텔 초록"], ["#93c5fd", "파스텔 파랑"], ["#c4b5fd", "파스텔 보라"], ["#cbd5e1", "파스텔 회색"],
];
const COLORS = COLOR_LIST.map(([c]) => c);
const COLOR_NAMES = COLOR_LIST.map(([, n]) => n);
const MIN_HOUR = 8;     // 넣을 수 있는 가장 이른 시각
const MAX_HOUR = 23;    // 넣을 수 있는 가장 늦은 시각
const BASE_START = 9;   // 기본으로 보여주는 범위 (수업이 벗어나면 자동으로 늘어나요)
const BASE_END = 18;

let classes = load();
let pickedColor = COLORS[0];
let editingId = null;   // 고치는 중인 수업 (없으면 null)

// 수업 하나 = { id, name, prof, credit, color, slots: [{ days, start, end, room }] }
// slots(시간 묶음)가 여러 개면 "월 9시 + 수 13시"처럼 요일마다 시간이 다른 수업도 한 번에 표현돼요.
// 예전 형식({ days, start, end, room })으로 저장된 수업은 자동으로 바꿔요.
function normalize(c) {
  if (Array.isArray(c.slots)) return c;
  const { days = [], start, end, room = "", ...rest } = c;
  return { ...rest, slots: [{ days, start, end, room }] };
}
function load() {
  try { return (JSON.parse(localStorage.getItem(TT_KEY)) || []).map(normalize); } catch (e) { return []; }
}

// 수업을 요일별 칸 단위로 펼치기: [{ c, day, start, end, room, key }]
function sessions(list = classes) {
  const out = [];
  list.forEach((c) => c.slots.forEach((s, si) => s.days.forEach((day) =>
    out.push({ c, day, start: s.start, end: s.end, room: s.room, key: `${c.id}-${si}-${day}` }))));
  return out;
}
function save() {
  try { localStorage.setItem(TT_KEY, JSON.stringify(classes)); } catch (e) { /* 저장 공간이 없으면 무시 */ }
}

// "09:30" → 570 (분)
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const $ = (id) => document.getElementById(id);

// 배경색이 밝으면 글자를 진하게, 어두우면 흰색으로
function textOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? "#1d2733" : "#ffffff";
}

// 화면 아래에 잠깐 뜨는 안내
let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

// ---------- 요일·시간 묶음 입력 줄 ----------
const MAX_SLOTS = 6;
function slotRow(s, i) {
  return `
    <div class="tt-slot">
      <div class="tt-slot-head"><span>${i + 1}번째 시간</span>
        <button type="button" class="tt-slot-del" aria-label="${i + 1}번째 시간 지우기">✕ 지우기</button></div>
      <div class="tt-days">${DAYS.map((d, di) =>
        `<label><input type="checkbox" value="${di}"${s.days.includes(di) ? " checked" : ""}><span>${d}</span></label>`).join("")}</div>
      <div class="tt-time">
        <input type="time" class="s-start" value="${s.start}" step="300" aria-label="${i + 1}번째 시작 시간">
        <span>~</span>
        <input type="time" class="s-end" value="${s.end}" step="300" aria-label="${i + 1}번째 끝 시간">
      </div>
      <input class="s-room" value="${esc(s.room || "")}" placeholder="강의실 (선택) 예: 제3공학관 301" maxlength="30" aria-label="${i + 1}번째 강의실">
    </div>`;
}
function readSlots() {
  return [...document.querySelectorAll("#ttSlots .tt-slot")].map((row) => ({
    days: [...row.querySelectorAll(".tt-days input:checked")].map((i) => Number(i.value)).sort((a, b) => a - b),
    start: row.querySelector(".s-start").value,
    end: row.querySelector(".s-end").value,
    room: row.querySelector(".s-room").value.trim(),
  }));
}
function drawSlots(slots) {
  $("ttSlots").innerHTML = slots.map(slotRow).join("");
  // 한 줄뿐이면 지우기 버튼 숨김
  document.querySelectorAll(".tt-slot-del").forEach((b) => (b.hidden = slots.length === 1));
  $("ttAddSlot").disabled = slots.length >= MAX_SLOTS;
}
$("ttAddSlot").addEventListener("click", () => {
  const slots = readSlots();
  const last = slots[slots.length - 1];
  // 새 줄은 요일만 비우고 시간은 앞 줄과 같게 (보통 수업 길이가 같아서)
  slots.push({ days: [], start: last.start, end: last.end, room: last.room });
  drawSlots(slots);
  const rows = document.querySelectorAll("#ttSlots .tt-slot");
  rows[rows.length - 1].querySelector(".tt-days input").focus();
});
$("ttSlots").addEventListener("click", (e) => {
  if (!e.target.classList.contains("tt-slot-del")) return;
  const rows = [...document.querySelectorAll("#ttSlots .tt-slot")];
  const i = rows.indexOf(e.target.closest(".tt-slot"));
  const slots = readSlots();
  slots.splice(i, 1);
  drawSlots(slots);
});

// 강의실·교수님은 원할 때만 입력 (설정 기억, 이미 적어 둔 수업을 고칠 땐 자동으로 펼침)
function setExtra(on) {
  $("ttExtra").checked = on;
  document.querySelector(".tt-form").classList.toggle("with-extra", on);
}
try { setExtra(localStorage.getItem(TT_KEY + "Extra") === "1"); } catch (e) { setExtra(false); }
$("ttExtra").addEventListener("change", () => {
  setExtra($("ttExtra").checked);
  try { localStorage.setItem(TT_KEY + "Extra", $("ttExtra").checked ? "1" : "0"); } catch (e) { /* 무시 */ }
});

// 색상 버튼 만들기
$("ttColors").innerHTML = COLORS.map((c, i) =>
  `<button type="button" style="background:${c}" data-color="${c}" aria-label="${COLOR_NAMES[i]}" title="${COLOR_NAMES[i]}"></button>`).join("")
  + `<label class="tt-custom" title="원하는 색 직접 고르기"><input type="color" id="ttCustom" aria-label="원하는 색 직접 고르기"><span>+</span></label>`;
// 팔레트에 없는 색은 직접 고르기 (고른 색이 무지개 동그라미 자리에 보여요)
$("ttCustom").addEventListener("input", (e) => {
  pickedColor = e.target.value;
  paintColorButtons();
});
$("ttColors").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  pickedColor = b.dataset.color;
  paintColorButtons();
});
function paintColorButtons() {
  document.querySelectorAll("#ttColors button").forEach((b) => {
    b.classList.toggle("on", b.dataset.color === pickedColor);
    b.setAttribute("aria-pressed", b.dataset.color === pickedColor);
  });
  const custom = !COLORS.includes(pickedColor);
  const label = document.querySelector(".tt-custom");
  label.classList.toggle("on", custom);
  label.style.background = custom ? pickedColor : "";
  if (custom) $("ttCustom").value = pickedColor;
}

function readForm() {
  // 학점은 0~6, 0.5 단위로 맞춰요
  const credit = Math.min(6, Math.max(0, Math.round((Number($("ttCredit").value) || 0) * 2) / 2));
  return {
    name: $("ttName").value.trim(),
    slots: readSlots(),
    prof: $("ttProf").value.trim(),
    credit,
    color: pickedColor,
  };
}

function check(c) {
  if (!c.name) return "과목명을 입력해 주세요.";
  for (const [i, s] of c.slots.entries()) {
    const n = c.slots.length > 1 ? `${i + 1}번째 시간: ` : "";
    if (!s.days.length) return n + "요일을 하나 이상 골라 주세요.";
    if (!s.start || !s.end) return n + "시간을 입력해 주세요.";
    if (toMin(s.end) <= toMin(s.start)) return n + "끝 시간이 시작 시간보다 늦어야 해요.";
    if (toMin(s.start) < MIN_HOUR * 60 || toMin(s.end) > MAX_HOUR * 60) return n + `${MIN_HOUR}시~${MAX_HOUR}시 사이 수업만 넣을 수 있어요.`;
  }
  // 같은 수업 안에서 시간 묶음끼리 겹치면 안 돼요
  const own = sessions([{ ...c, id: 0 }]);
  for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) {
    if (sameTime(own[i], own[j])) return `${DAYS[own[i].day]}요일 시간이 같은 수업 안에서 서로 겹쳐요.`;
  }
  return "";
}

function resetForm() {
  editingId = null;
  $("formTitle").textContent = "수업 추가";
  $("ttSave").textContent = "시간표에 넣기";
  $("ttCancel").hidden = true;
  $("ttDelete").hidden = true;
  $("ttName").value = "";
  $("ttProf").value = "";
  drawSlots([{ days: [], start: "09:00", end: "10:30", room: "" }]);
  // 아직 안 쓴 색을 먼저 골라 줘요 (다 썼으면 순서대로)
  const used = new Set(classes.map((c) => c.color));
  pickedColor = COLORS.find((c) => !used.has(c)) || COLORS[classes.length % COLORS.length];
  paintColorButtons();
}

$("ttSave").addEventListener("click", saveForm);
function saveForm() {
  const c = readForm();
  const err = check(c);
  $("ttMsg").textContent = err;
  if (err) return;
  $("ttCredit").value = c.credit;
  const wasEditing = !!editingId;
  if (editingId) {
    classes = classes.map((x) => (x.id === editingId ? { ...x, ...c } : x));
  } else {
    classes.push({ id: Date.now(), ...c });
  }
  // 저장은 하되, 겹치는 수업이 있으면 이름을 알려줘요
  const id = wasEditing ? editingId : classes[classes.length - 1].id;
  const mine = classes.find((x) => x.id === id);
  const mySess = sessions([mine]);
  const others = [...new Set(sessions().filter((s) => s.c.id !== id && mySess.some((m) => sameTime(m, s))).map((s) => `'${s.c.name}'`))];
  toast(wasEditing ? `✏️ '${c.name}' 수정했어요` : `✅ '${c.name}' 추가했어요`);
  save();
  resetForm();
  render();
  $("ttMsg").textContent = others.length ? `⚠️ ${others.join(", ")} 수업과 시간이 겹쳐요.` : "";
}

// 입력 칸에서 Enter → 저장, Esc → 고치기 취소
document.querySelector(".tt-form").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing && e.target.tagName === "INPUT" && e.target.type !== "checkbox") {
    e.preventDefault();
    saveForm();
  } else if (e.key === "Escape" && editingId) {
    $("ttMsg").textContent = "";
    resetForm();
  }
});

// '토요일도 보기' 설정 기억하기
try { $("ttSat").checked = localStorage.getItem(TT_KEY + "Sat") === "1"; } catch (e) { /* 무시 */ }
$("ttSat").addEventListener("change", () => {
  try { localStorage.setItem(TT_KEY + "Sat", $("ttSat").checked ? "1" : "0"); } catch (e) { /* 무시 */ }
  render();
});
$("ttCancel").addEventListener("click", () => { $("ttMsg").textContent = ""; resetForm(); });

$("ttDelete").addEventListener("click", () => {
  const c = classes.find((x) => x.id === editingId);
  if (!c || !confirm(`'${c.name}' 수업을 시간표에서 지울까요?`)) return;
  classes = classes.filter((x) => x.id !== editingId);
  toast(`🗑 '${c.name}' 지웠어요`);
  save();
  resetForm();
  render();
});

// 수업 칸을 누르면 폼으로 불러와서 고치기
function startEdit(id) {
  const c = classes.find((x) => x.id === id);
  if (!c) return;
  editingId = id;
  $("formTitle").textContent = "수업 고치기";
  $("ttSave").textContent = "고친 내용 저장";
  $("ttCancel").hidden = false;
  $("ttDelete").hidden = false;
  $("ttName").value = c.name;
  drawSlots(c.slots);
  if (c.prof || c.slots.some((s) => s.room)) setExtra(true);
  $("ttProf").value = c.prof;
  $("ttCredit").value = c.credit;
  pickedColor = c.color;
  paintColorButtons();
  $("ttMsg").textContent = "";
  $("ttName").focus();
}

$("ttGrid").addEventListener("click", (e) => {
  const b = e.target.closest(".tt-block");
  if (b) startEdit(Number(b.dataset.id));
});

// 같은 요일, 시간이 겹치는 두 칸인지
function sameTime(a, b) {
  return a.day === b.day && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);
}
// 다른 수업과 겹치는 칸(key)과 수업(id) 모으기
function clashInfo() {
  const keys = new Set(), ids = new Set();
  const all = sessions();
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    if (a.c.id !== b.c.id && sameTime(a, b)) { keys.add(a.key); keys.add(b.key); ids.add(a.c.id); ids.add(b.c.id); }
  }));
  return { keys, ids };
}

// 보여줄 시간 범위: 기본 9~18시, 수업이 더 이르거나 늦으면 그만큼 늘려요
function hourRange() {
  let start = BASE_START, end = BASE_END;
  sessions().forEach((s) => {
    start = Math.min(start, Math.floor(toMin(s.start) / 60));
    end = Math.max(end, Math.ceil(toMin(s.end) / 60));
  });
  return [start, end];
}

// 한 요일에서 겹치는 수업은 칸을 나눠 나란히 놓아요 (lane: 몇 번째 줄, lanes: 몇 줄로 나눌지)
function layoutDay(list) {
  const sorted = [...list].sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(b.end) - toMin(a.end));
  const pos = new Map();
  let group = [], laneEnds = [], groupEnd = -1;
  const close = () => group.forEach((c) => (pos.get(c.key).lanes = laneEnds.length));
  sorted.forEach((c) => {
    const s = toMin(c.start), e = toMin(c.end);
    if (s >= groupEnd) { close(); group = []; laneEnds = []; }   // 앞 묶음과 안 겹치면 새 묶음
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(e); } else laneEnds[lane] = e;
    pos.set(c.key, { lane, lanes: 1 });
    group.push(c);
    groupEnd = Math.max(groupEnd, e);
  });
  close();
  return pos;
}

function render() {
  const [START_HOUR, END_HOUR] = hourRange();
  // 토요일 수업이 있거나 '토요일도 보기'를 켜면 6일 표시
  const all = sessions();
  const hasSat = all.some((s) => s.day === 5);
  const showDays = DAYS.slice(0, $("ttSat").checked || hasSat ? 6 : 5);
  const hours = END_HOUR - START_HOUR;
  const grid = $("ttGrid");
  const clashes = clashInfo().keys;
  const now = new Date();
  const todayIdx = (now.getDay() + 6) % 7;            // 월=0 … 일=6
  const nowMin = now.getHours() * 60 + now.getMinutes();
  grid.style.gridTemplateColumns = `var(--timecol) repeat(${showDays.length}, minmax(var(--colmin), 1fr))`;

  let html = `<div></div>` + showDays.map((d, i) => `<div class="tt-head${i === todayIdx ? " today" : ""}">${d}</div>`).join("");
  html += `<div class="tt-times">` +
    Array.from({ length: hours }, (_, i) => `<div>${START_HOUR + i}</div>`).join("") + `</div>`;

  showDays.forEach((_, di) => {
    html += `<div class="tt-col${di === todayIdx ? " today" : ""}" style="height:calc(var(--hour) * ${hours})">`;
    const today = all.filter((s) => s.day === di);
    const pos = layoutDay(today);
    today.forEach((s) => {
      const { c } = s;
      const { lane, lanes } = pos.get(s.key);
      const side = lanes > 1 ? `left:calc(${(lane / lanes) * 100}% + 2px);right:auto;width:calc(${100 / lanes}% - 4px);` : "";
      const top = (toMin(s.start) - START_HOUR * 60) / 60;
      const len = (toMin(s.end) - toMin(s.start)) / 60;
      const isNow = di === todayIdx && nowMin >= toMin(s.start) && nowMin < toMin(s.end);
      const short = (len < 1 || lanes > 1 ? " short" : "") + (lanes > 1 ? " split" : "");   // 짧거나 칸을 나눈 수업은 과목명만
      html += `<button class="tt-block${short}${clashes.has(s.key) ? " clash" : ""}${isNow ? " now" : ""}" data-id="${c.id}"
        title="${esc(c.name)} ${s.start}~${s.end}${s.room ? " · " + esc(s.room) : ""}${c.prof ? " · " + esc(c.prof) : ""}"
        style="${side}top:calc(var(--hour) * ${top});height:calc(var(--hour) * ${len});background:${c.color};color:${textOn(c.color)}">
        <b>${esc(c.name)}</b><span class="tt-room">${esc(s.room)}</span><small>${s.start}~${s.end}</small></button>`;
    });
    // 오늘 칸에 지금 시각을 빨간 선으로
    if (di === todayIdx && nowMin >= START_HOUR * 60 && nowMin <= END_HOUR * 60) {
      html += `<div class="tt-nowline" style="top:calc(var(--hour) * ${(nowMin - START_HOUR * 60) / 60})"></div>`;
    }
    html += `</div>`;
  });
  if (!classes.length) {
    html += `<div class="tt-empty">🗓️<br>아직 텅 빈 시간표예요.<br><small>수업을 추가해 보세요!</small></div>`;
  }
  grid.innerHTML = html;
  renderList();
  renderSummary();
}

// 총 학점과 일주일 수업 시간
function renderSummary() {
  const credits = classes.reduce((sum, c) => sum + c.credit, 0);
  const clashCount = clashInfo().ids.size;
  const minutes = sessions().reduce((sum, s) => sum + toMin(s.end) - toMin(s.start), 0);
  $("ttSummary").innerHTML = classes.length
    ? `수업 <b>${classes.length}</b>개 · 총 <b>${credits}</b>학점 · 일주일에 <b>${Math.floor(minutes / 60)}시간${minutes % 60 ? " " + (minutes % 60) + "분" : ""}</b> 수업`
      + (clashCount ? ` · <b style="color:#dc2626">⚠️ 겹치는 수업 ${clashCount}개</b>` : "")
      + ` · <a href="grade.html" style="color:var(--blue);text-decoration:underline">🧮 학점 계산기로 →</a>`
    : "수업을 추가하면 총 학점이 계산돼요.";
}

// ---------- 이미지(PNG)로 저장: 화면과 상관없이 캔버스에 새로 그려요 ----------
const FONT = '"Pretendard Variable", "Pretendard", -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';

// 글자를 칸 너비에 맞게 여러 줄로 자르기 (한글은 글자 단위)
function wrapText(ctx, text, maxW, maxLines) {
  const lines = [];
  let line = "";
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      lines.push(line);
      line = ch.trim() ? ch : "";
      if (lines.length === maxLines) break;
    } else line += ch;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && lines.join("").length < text.length) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + "…";
  }
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function exportPng() {
  if (!classes.length) { toast("먼저 수업을 넣어 주세요"); return; }
  const [sh, eh] = hourRange();
  const all = sessions();
  const days = DAYS.slice(0, $("ttSat").checked || all.some((s) => s.day === 5) ? 6 : 5);
  const W = 900, PAD = 24, TIME_W = 36, TITLE_H = 70, HEAD_H = 36, HOUR_H = 64;
  const colW = (W - PAD * 2 - TIME_W) / days.length;
  const H = TITLE_H + HEAD_H + (eh - sh) * HOUR_H + PAD + 24;
  const S = 2;   // 선명하게 2배로 그리기
  const cv = document.createElement("canvas");
  cv.width = W * S; cv.height = H * S;
  const ctx = cv.getContext("2d");
  ctx.scale(S, S);

  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
  // 제목과 요약
  const credits = classes.reduce((s, c) => s + c.credit, 0);
  ctx.fillStyle = "#1d2733"; ctx.font = `800 24px ${FONT}`; ctx.textBaseline = "top";
  ctx.fillText("내 시간표", PAD, PAD);
  ctx.fillStyle = "#64748b"; ctx.font = `500 14px ${FONT}`;
  ctx.fillText(`수업 ${classes.length}개 · 총 ${credits}학점`, PAD, PAD + 34);

  const top = TITLE_H + HEAD_H, left = PAD + TIME_W;
  // 요일 머리
  ctx.font = `800 14px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  days.forEach((d, i) => { ctx.fillStyle = "#1d2733"; ctx.fillText(d, left + colW * i + colW / 2, TITLE_H + HEAD_H / 2); });
  // 가로줄(시간)과 세로줄(요일)
  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;
  ctx.font = `500 11px ${FONT}`; ctx.textAlign = "right"; ctx.textBaseline = "top";
  for (let h = sh; h <= eh; h++) {
    const y = top + (h - sh) * HOUR_H + 0.5;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(W - PAD, y); ctx.stroke();
    if (h < eh) { ctx.fillStyle = "#94a3b8"; ctx.fillText(String(h), left - 6, y + 2); }
  }
  for (let i = 0; i <= days.length; i++) {
    const x = left + colW * i + 0.5;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + (eh - sh) * HOUR_H); ctx.stroke();
  }
  // 수업 칸
  days.forEach((_, di) => {
    const list = all.filter((s) => s.day === di);
    const pos = layoutDay(list);
    list.forEach((s) => {
      const { c } = s;
      const { lane, lanes } = pos.get(s.key);
      const bw = colW / lanes;
      const x = left + colW * di + bw * lane + 3;
      const y = top + ((toMin(s.start) - sh * 60) / 60) * HOUR_H + 2;
      const w = bw - 6, h = ((toMin(s.end) - toMin(s.start)) / 60) * HOUR_H - 4;
      ctx.fillStyle = c.color; roundRect(ctx, x, y, w, h, 8); ctx.fill();
      ctx.save(); roundRect(ctx, x, y, w, h, 8); ctx.clip();
      ctx.fillStyle = textOn(c.color); ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.font = `800 13px ${FONT}`;
      const nameLines = wrapText(ctx, c.name, w - 12, Math.max(1, Math.floor((h - 8) / 17)));
      nameLines.forEach((l, i) => ctx.fillText(l, x + 6, y + 6 + i * 17));
      let ty = y + 8 + nameLines.length * 17;
      ctx.font = `500 11px ${FONT}`;
      [s.room, `${s.start}~${s.end}`].filter(Boolean).forEach((t) => {
        if (ty + 13 > y + h) return;
        ctx.fillText(wrapText(ctx, t, w - 12, 1)[0], x + 6, ty);
        ty += 15;
      });
      ctx.restore();
    });
  });
  // 아래 출처
  ctx.fillStyle = "#94a3b8"; ctx.font = `500 11px ${FONT}`; ctx.textAlign = "right"; ctx.textBaseline = "bottom";
  ctx.fillText("ERICA LIFE", W - PAD, H - 10);

  cv.toBlob((blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ERICA_시간표.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("🖼️ 시간표 이미지를 저장했어요");
  });
}
$("ttPng").addEventListener("click", exportPng);

// 아래쪽 수업 목록 (요일·시간 순)
function renderList() {
  const list = $("ttList");
  if (!classes.length) {
    list.innerHTML = `<li class="empty">아직 수업이 없어요. '➕ 수업 추가'에서 넣어 보세요.</li>`;
    return;
  }
  // 첫 수업 칸(요일·시간)이 빠른 순서
  const firstOf = (c) => Math.min(...sessions([c]).map((s) => s.day * 1440 + toMin(s.start)));
  const sorted = [...classes].sort((a, b) => firstOf(a) - firstOf(b));
  const slotText = (s) => `${s.days.map((d) => DAYS[d]).join("")} ${s.start}~${s.end}${s.room ? ` (${esc(s.room)})` : ""}`;
  list.innerHTML = sorted.map((c) => `
    <li data-id="${c.id}" tabindex="0" title="눌러서 고치기">
      <span><span class="dot" style="background:${c.color}"></span><b>${esc(c.name)}</b>
        <small style="color:var(--muted)">· ${c.slots.map(slotText).join(" / ")}${c.prof ? " · " + esc(c.prof) + " 교수님" : ""}</small></span>
      <span class="tt-credit">${c.credit}학점</span>
    </li>`).join("");
}

// 목록에서 눌러도 고치기 (모바일에서 작은 칸 누르기 어려울 때)
function editFromList(e) {
  const li = e.target.closest("li[data-id]");
  if (!li) return;
  startEdit(Number(li.dataset.id));
  document.querySelector(".tt-form").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("ttList").addEventListener("click", editFromList);
$("ttList").addEventListener("keydown", (e) => { if (e.key === "Enter") editFromList(e); });

// 백업 파일(JSON) 저장·불러오기: 다른 기기로 옮기거나 학기가 바뀔 때
$("ttExport").addEventListener("click", () => {
  if (!classes.length) { toast("저장할 수업이 없어요"); return; }
  const blob = new Blob([JSON.stringify(classes, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "ERICA_시간표.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
$("ttImport").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const list = JSON.parse(reader.result);
      if (!Array.isArray(list)) throw new Error();
      // 형식이 맞는 수업만 골라 기본값을 채워요
      const clean = list.filter((c) => c && c.name).map(normalize)
        .map((c, i) => ({
          id: Date.now() + i,
          name: String(c.name).slice(0, 30),
          slots: (Array.isArray(c.slots) ? c.slots : []).filter((s) => s && Array.isArray(s.days) && TIME_RE.test(s.start) && TIME_RE.test(s.end))
            .map((s) => ({
              days: [...new Set(s.days.map(Number).filter((d) => d >= 0 && d <= 5))].sort((a, b) => a - b),
              start: s.start, end: s.end,
              room: String(s.room || "").slice(0, 30),
            })),
          prof: String(c.prof || "").slice(0, 20),
          credit: Math.min(6, Math.max(0, Number(c.credit) || 0)),
          color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color.toLowerCase() : COLORS[i % COLORS.length],
        }))
        .filter((c) => c.slots.length && !check(c));
      if (!clean.length) throw new Error();
      if (!confirm(`백업에서 수업 ${clean.length}개를 불러와 지금 시간표를 바꿀까요?`)) return;
      classes = clean;
      save();
      resetForm();
      render();
      toast(`⬆️ 수업 ${clean.length}개를 불러왔어요`);
    } catch (err) {
      alert("ERICA LIFE 시간표 백업 파일이 아니에요.");
    } finally {
      e.target.value = "";
    }
  };
  reader.readAsText(file);
});

$("ttClear").addEventListener("click", () => {
  if (!classes.length || !confirm("시간표의 수업을 모두 지울까요?")) return;
  classes = [];
  save();
  resetForm();
  render();
});

resetForm();
render();
setInterval(render, 60 * 1000);   // 1분마다 현재 시각 선 갱신
