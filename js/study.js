// 공부 타이머: 과목별 공부 시간을 재고 localStorage에 저장
const KEY = "erica-study-records";

const $ = (id) => document.getElementById(id);
const display = $("display");
const subjectInput = $("subject");
const startBtn = $("startBtn");
const pauseBtn = $("pauseBtn");
const stopBtn = $("stopBtn");

let records = JSON.parse(localStorage.getItem(KEY) || "[]");
let elapsed = 0;       // 지금까지 누적된 ms (일시정지 전까지)
let startedAt = null;  // 현재 구간 시작 시각
let tick = null;

function fmt(ms) {
  const s = Math.floor(ms / 1000);
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

function fmtMin(ms) {
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min}분`;
  return `${Math.floor(min / 60)}시간 ${min % 60}분`;
}

function current() {
  return elapsed + (startedAt ? Date.now() - startedAt : 0);
}

const BASE_TITLE = document.title;

// 뽀모도로: 25분 공부할 때마다 소리와 메시지로 쉬는 시간을 알려줘요
const POMO_MS = 25 * 60 * 1000;
const pomoToggle = document.getElementById("pomoToggle");
pomoToggle.checked = localStorage.getItem("erica-study-pomo") === "1";
pomoToggle.onchange = () => localStorage.setItem("erica-study-pomo", pomoToggle.checked ? "1" : "0");
let lastPomo = 0;
let audio = null;
// 아이폰은 기본으로 '벨소리 무음 스위치'를 켜면 웹 소리(Web Audio)도 꺼져요.
// '미디어 재생'이라고 알려 주면(iOS 17+) 유튜브처럼 무음 모드에서도 들려요.
try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* 지원 안 하는 브라우저 */ }
function audioCtx() {
  if (!audio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio = new AC();
  }
  // suspended(아직 안 깨움)·interrupted(전화·다른 앱 때문에 멈춤) 모두 다시 깨워요
  if (audio.state !== "running" && audio.state !== "closed") audio.resume().catch(() => {});
  return audio;
}
// 브라우저는 사용자가 한 번이라도 누른 뒤에만 소리를 허락해요 → 첫 클릭·키 입력 때 미리 준비
["pointerdown", "keydown"].forEach((ev) => document.addEventListener(ev, audioCtx, { passive: true }));
function beep() {
  try {
    // 아직 한 번도 누르지 않았으면(새로고침 직후) 소리는 건너뛰고 화면 알림만 보여 줘요
    const ctx = audio && audio.state === "running" ? audio : null;
    if (!ctx) return;
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator();
      o.frequency.value = 880;
      o.connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.15);
    });
  } catch (e) { /* 소리를 못 내는 환경이면 무시 */ }
}
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 6000);
}

function render() {
  display.textContent = fmt(current());
  const pomoCount = Math.floor(current() / POMO_MS);
  if (pomoToggle.checked && startedAt && pomoCount > lastPomo) {
    beep();
    toast(`🍅 ${pomoCount * 25}분 집중 완료! 5분 쉬어가세요.`);
  }
  lastPomo = pomoCount;
  // 다른 탭에 있어도 브라우저 탭 제목에서 시간을 볼 수 있게
  document.title = startedAt ? `⏱️ ${fmt(current())} · ${subjectInput.value.trim()}` : BASE_TITLE;
}

// 진행 중인 타이머를 저장해서, 새로고침하거나 창을 닫았다 열어도 이어서 재요
const RUN_KEY = "erica-study-running";
function saveRunning() {
  if (startedAt || elapsed) localStorage.setItem(RUN_KEY, JSON.stringify({ subject: subjectInput.value.trim(), elapsed, startedAt }));
  else localStorage.removeItem(RUN_KEY);
}

function startTimer() {
  if (!subjectInput.value.trim()) {
    alert("공부할 과목을 먼저 입력해주세요!");
    subjectInput.focus();
    return;
  }
  startedAt = Date.now();
  clearInterval(tick);
  tick = setInterval(render, 250);
  subjectInput.disabled = true;
  startBtn.disabled = true;
  pauseBtn.disabled = false;
  stopBtn.disabled = false;
  saveRunning();
  emitTimer("start");
}

function pauseTimer() {
  elapsed = current();
  startedAt = null;
  clearInterval(tick);
  startBtn.disabled = false;
  startBtn.textContent = "▶ 계속";
  pauseBtn.disabled = true;
  saveRunning();
  render();
  emitTimer("pause");
}

startBtn.onclick = startTimer;
pauseBtn.onclick = pauseTimer;

stopBtn.onclick = () => {
  const total = current();
  clearInterval(tick);
  if (total >= 1000) {
    records.unshift({
      subject: subjectInput.value.trim(),
      ms: total,
      date: new Date().toISOString(),
    });
    save();
  }
  elapsed = 0;
  startedAt = null;
  subjectInput.disabled = false;
  startBtn.disabled = false;
  startBtn.textContent = "▶ 시작";
  pauseBtn.disabled = true;
  stopBtn.disabled = true;
  saveRunning();
  render();
  emitTimer("stop");
};

// 단축키: 과목 입력칸에서 Enter = 시작, 스페이스바 = 시작/일시정지
subjectInput.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) startTimer(); });
document.addEventListener("keydown", (e) => {
  if (e.code !== "Space" || ["INPUT", "BUTTON", "TEXTAREA"].includes(document.activeElement.tagName)) return;
  e.preventDefault();
  if (startedAt) pauseTimer();
  else if (subjectInput.value.trim()) startTimer();
});

// 저장된 타이머 복원
(function restore() {
  const saved = JSON.parse(localStorage.getItem(RUN_KEY) || "null");
  if (!saved) return;
  subjectInput.value = saved.subject;
  elapsed = saved.elapsed || 0;
  if (saved.startedAt) {
    startedAt = saved.startedAt;
    tick = setInterval(render, 250);
    startBtn.disabled = true;
  } else {
    startBtn.textContent = "▶ 계속";
  }
  subjectInput.disabled = true;
  pauseBtn.disabled = !saved.startedAt;
  stopBtn.disabled = false;
  lastPomo = Math.floor(current() / POMO_MS); // 새로고침 직후 알림이 바로 울리지 않게
})();

// ---------- 다른 기능(알람·백색소음·같이 공부하기)이 타이머를 읽고 쓰는 창구 ----------
function todaySavedMs() {
  const today = new Date().toDateString();
  return records.filter((r) => new Date(r.date).toDateString() === today).reduce((a, r) => a + r.ms, 0);
}
function emitTimer(type) {
  document.dispatchEvent(new CustomEvent("studytimer", { detail: { type } }));
}
window.StudyTimer = {
  get running() { return !!startedAt; },
  get elapsed() { return current(); },                     // 이번 공부의 누적 시간(ms)
  get subject() { return subjectInput.value.trim(); },
  get active() { return !!startedAt || elapsed > 0; },      // 시작했거나 일시정지 중
  todayMs: () => todaySavedMs() + current(),               // 오늘 저장한 기록 + 지금 재는 시간
  pause: () => { if (startedAt) pauseTimer(); },
  audio: audioCtx,                                         // 모든 소리가 같이 쓰는 오디오
  toast,
  baseTitle: BASE_TITLE,
};

$("clearBtn").onclick = () => {
  if (confirm("모든 공부 기록을 삭제할까요?")) {
    records = [];
    save();
  }
};

// 공부 기록을 엑셀에서 열 수 있는 CSV 파일로 내려받기
$("csvBtn").onclick = () => {
  if (!records.length) return alert("내보낼 기록이 없어요.");
  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const rows = [["날짜", "시각", "과목", "공부 시간(분)"]].concat(records.map((r) => {
    const d = new Date(r.date);
    return [d.toLocaleDateString("ko-KR"), d.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }), r.subject, Math.round(r.ms / 60000)];
  }));
  const csv = "﻿" + rows.map((row) => row.map(esc).join(",")).join("\n"); // BOM: 엑셀에서 한글 안 깨지게
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `공부기록_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// 오늘 목표 시간 (분) — 브라우저에 기억해요
const GOAL_KEY = "erica-study-goal";
const goalInput = $("goalInput");
goalInput.value = localStorage.getItem(GOAL_KEY) || 120;
goalInput.onchange = () => {
  goalInput.value = Math.min(1440, Math.max(10, Number(goalInput.value) || 120));
  localStorage.setItem(GOAL_KEY, goalInput.value);
  renderRecords();
};
function renderGoal(todayMs) {
  const goalMs = Number(goalInput.value) * 60000;
  const pct = Math.min(100, Math.round((todayMs / goalMs) * 100));
  $("goalFill").style.width = `${pct}%`;
  $("goalFill").classList.toggle("done", pct >= 100);
  $("goalText").textContent = pct >= 100 ? "🎉 오늘 목표 달성!" : `${pct}% · ${fmtMin(goalMs - todayMs)} 남았어요`;
}

// 최근 7일 막대그래프
function renderWeek() {
  const days = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date();
    d.setDate(d.getDate() - k);
    const ms = records.filter((r) => new Date(r.date).toDateString() === d.toDateString()).reduce((a, r) => a + r.ms, 0);
    days.push({ label: k === 0 ? "오늘" : ["일", "월", "화", "수", "목", "금", "토"][d.getDay()], ms });
  }
  // 연속 공부 일수: 오늘(또는 어제)부터 거꾸로 하루도 빠짐없이 공부한 날 수
  const studied = new Set(records.map((r) => new Date(r.date).toDateString()));
  let streak = 0;
  const cur = new Date();
  if (!studied.has(cur.toDateString())) cur.setDate(cur.getDate() - 1);
  while (studied.has(cur.toDateString())) { streak++; cur.setDate(cur.getDate() - 1); }
  $("streak").textContent = streak ? `🔥 ${streak}일 연속 공부 중` : "";

  const max = Math.max(...days.map((d) => d.ms), 1);
  $("week").innerHTML = days.map((d) => `
    <div class="day" title="${fmtMin(d.ms)}">
      <small>${d.ms ? fmtMin(d.ms) : ""}</small>
      <div class="col"><span style="height:${(d.ms / max) * 100}%"></span></div>
      <b>${d.label}</b>
    </div>`).join("");
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(records));
  renderRecords();
}

function renderRecords() {
  const list = $("records");
  list.innerHTML = "";
  if (!records.length) {
    list.innerHTML = '<li class="empty">아직 기록이 없어요. 첫 공부를 시작해보세요!</li>';
  }
  records.forEach((r, i) => {
    const d = new Date(r.date);
    const li = document.createElement("li");
    li.innerHTML = `
      <span><b></b> · ${fmt(r.ms)}</span>
      <span>${d.toLocaleDateString("ko-KR")} ${d.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}
        <button class="del" data-i="${i}">삭제</button></span>`;
    li.querySelector("b").textContent = r.subject; // 사용자 입력은 textContent로 안전하게
    list.appendChild(li);
  });
  list.querySelectorAll(".del").forEach((btn) => {
    btn.onclick = () => {
      const r = records[Number(btn.dataset.i)];
      if (!confirm(`'${r.subject}' ${fmt(r.ms)} 기록을 삭제할까요?`)) return;
      records.splice(Number(btn.dataset.i), 1);
      save();
    };
  });

  // 오늘 총합
  const today = new Date().toDateString();
  const todayMs = records
    .filter((r) => new Date(r.date).toDateString() === today)
    .reduce((a, r) => a + r.ms, 0);
  $("todayTotal").textContent = fmtMin(todayMs);
  renderGoal(todayMs);
  renderWeek();

  // 과목별 막대그래프
  const bySubject = {};
  records.forEach((r) => (bySubject[r.subject] = (bySubject[r.subject] || 0) + r.ms));
  const entries = Object.entries(bySubject).sort((a, b) => b[1] - a[1]);
  const max = entries.length ? entries[0][1] : 1;
  const bars = $("subjectBars");
  bars.innerHTML = entries.length ? "" : '<p class="empty">기록이 쌓이면 여기에 표시돼요.</p>';
  entries.forEach(([name, ms]) => {
    const div = document.createElement("div");
    div.className = "bar-wrap";
    div.innerHTML = `<div class="bar-label"><span></span><span>${fmtMin(ms)}</span></div>
      <div class="bar"><span style="width:${(ms / max) * 100}%"></span></div>`;
    div.querySelector(".bar-label span").textContent = name;
    bars.appendChild(div);
  });

  // 최근 과목 빠른 선택 버튼 (최대 5개)
  const recent = [...new Set(records.map((r) => r.subject))].slice(0, 5);
  const box = $("recentSubjects");
  box.innerHTML = "";
  recent.forEach((s) => {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = s;
    b.onclick = () => { if (!subjectInput.disabled) subjectInput.value = s; };
    box.appendChild(b);
  });

  // 과목 자동완성
  const dl = $("subject-list");
  dl.innerHTML = "";
  Object.keys(bySubject).forEach((s) => {
    const opt = document.createElement("option");
    opt.value = s;
    dl.appendChild(opt);
  });
}

renderRecords();
render();
