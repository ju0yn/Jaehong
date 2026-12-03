// 게임 진행 로직 (학과·이벤트 데이터는 game-data.js)

// ---------------- 게임 상태 ----------------
let S, prob, semester, dept;
const $ = (id) => document.getElementById(id);
const screen = $("screen");

function clamp01(x) { return Math.max(0.01, Math.min(0.95, x)); }
function pct(p) { return `${Math.round(p * 100)}%`; }

function resetState() {
  S = { gpa: 3.0, spec: 10, network: 20, mental: 70, money: 30 };
  prob = 1;
  semester = 0;
  dept = null;
  $("log").innerHTML = "";
}

function apply(eff) {
  for (const [k, v] of Object.entries(eff || {})) S[k] += v;
  S.gpa = Math.max(0, Math.min(4.5, Math.round(S.gpa * 100) / 100));
  ["spec", "network", "mental"].forEach((k) => (S[k] = Math.max(0, Math.min(100, S[k]))));
}

function renderStats() {
  const box = $("statsBox");
  box.style.display = "grid";
  box.innerHTML = `
    <div class="stat"><b>${S.gpa.toFixed(2)}</b><small>학점</small></div>
    <div class="stat"><b>${S.spec}</b><small>스펙</small></div>
    <div class="stat"><b>${S.network}</b><small>인맥</small></div>
    <div class="stat"><b>${S.mental}</b><small>멘탈</small></div>
    <div class="stat"><b>${S.money.toLocaleString()}</b><small>돈(만원)</small></div>`;
}

function log(msg) {
  const p = document.createElement("div");
  p.textContent = `· ${msg}`;
  $("log").prepend(p);
}

// 큰 수를 한국식(만/억/조)으로 표기
function koreanNumber(n) {
  n = Math.round(n);
  const units = [["경", 1e16], ["조", 1e12], ["억", 1e8], ["만", 1e4]];
  for (const [u, v] of units) if (n >= v) return `${(n / v).toFixed(n / v >= 100 ? 0 : 1)}${u}`;
  return n.toLocaleString();
}

// ---------------- 화면 ----------------
function startScreen() {
  resetState();
  $("statsBox").style.display = "none";
  screen.innerHTML = `
    <div class="stage">입학</div>
    <div class="event-title">🦁 한양대학교 ERICA 합격을 축하합니다!</div>
    <p>어느 학과에 입학할까요? 학과마다 시작 능력치와 진로가 달라요.</p>
    <div class="dept-grid" id="deptGrid"></div>`;
  DEPTS.forEach((d) => {
    const b = document.createElement("button");
    b.className = "choice";
    b.innerHTML = `${d.icon} <b>${d.name}</b>`;
    b.onclick = () => {
      dept = d;
      prob *= 1 / DEPTS.length;
      apply(d.bonus);
      log(`${d.name}에 입학했다.`);
      nextSemester();
    };
    $("deptGrid").appendChild(b);
  });
}

function nextSemester() {
  renderStats();
  if (S.mental <= 0) return burnoutEnding();
  if (semester >= SEMESTERS.length) return jobScreen();

  // 3% 확률로 특별 이벤트
  let ev;
  if (Math.random() < 0.03) {
    ev = RARE_EVENTS[Math.floor(Math.random() * RARE_EVENTS.length)];
    prob *= 0.03 / RARE_EVENTS.length;
  } else {
    ev = EVENTS[Math.floor(Math.random() * EVENTS.length)];
    prob *= 0.97 / EVENTS.length;
  }
  showEvent(ev, SEMESTERS[semester]);
}

function showEvent(ev, stage) {
  screen.innerHTML = `
    <div class="stage">${dept.icon} ${dept.name} · ${stage}</div>
    <div class="event-title">${ev.title}</div>
    <p>${ev.text}</p>
    <div class="choices" id="choices"></div>`;
  ev.choices.forEach((c) => {
    const p = typeof c.p === "function" ? c.p(S) : c.p;
    const b = document.createElement("button");
    b.className = "choice";
    b.textContent = c.label + (typeof c.p === "function" ? ` (${pct(p)})` : "");
    b.onclick = () => resolve(c, p);
    $("choices").appendChild(b);
  });
}

function resolve(c, p) {
  let msg, success = true;
  if (p !== undefined) {
    success = Math.random() < p;
    prob *= success ? p : 1 - p;
  }
  if (success) { apply(c.ok); msg = c.okMsg; }
  else { apply(c.fail); msg = c.failMsg; }

  const rare = p !== undefined && success && p < 0.1;
  log(`[${SEMESTERS[semester]}] ${msg}`);
  semester++;
  renderStats();
  screen.innerHTML = `
    <div class="stage">${dept.icon} ${dept.name} · ${SEMESTERS[semester - 1]} 결과</div>
    <div class="result-msg ${rare ? "rare" : ""}">${success ? "✅" : "❌"} ${msg}</div>
    <div style="text-align:center;margin-top:18px">
      <button class="btn" id="nextBtn">${semester >= SEMESTERS.length ? "🎓 졸업하기" : "다음 학기 ▶"}</button>
    </div>`;
  $("nextBtn").onclick = nextSemester;
}

function jobScreen() {
  screen.innerHTML = `
    <div class="stage">🎓 졸업 후</div>
    <div class="event-title">졸업을 축하합니다! 이제 어떤 길로 갈까요?</div>
    <p>지금까지 쌓은 능력치에 따라 성공 확률이 달라져요.</p>
    <div class="choices" id="choices"></div>`;
  JOB_PATHS.forEach((j) => {
    const p = j.chance(S);
    const b = document.createElement("button");
    b.className = "choice";
    b.innerHTML = `${j.label} → <b>${dept.jobs[j.key]}</b> <small>(성공 확률 ${pct(p)})</small>`;
    b.onclick = () => {
      const success = Math.random() < p;
      prob *= success ? p : 1 - p;
      ending(j, success);
    };
    $("choices").appendChild(b);
  });
}

function ending(job, success) {
  const odds = 1 / prob;
  const title = success ? dept.jobs[job.key] : "취업 준비생 (N수 중)";
  const icon = success ? "🎉" : "📚";
  const legend = odds >= 8e9;
  log(success ? `${title}(으)로 사회에 첫발을 내디뎠다!` : "아쉽게 떨어졌다. 하지만 인생은 길다.");
  screen.innerHTML = `
    <div class="ending">
      <div class="big">${icon}</div>
      <div class="stage">${dept.name} 졸업</div>
      <div class="event-title">${title}</div>
      <p>최종 학점 ${S.gpa.toFixed(2)} · 스펙 ${S.spec} · 인맥 ${S.network} · 멘탈 ${S.mental} · 자산 ${S.money.toLocaleString()}만원</p>
      <div class="odds">당신의 인생은 약 ${koreanNumber(odds)}분의 1</div>
      ${legend ? '<p class="rare" style="margin-top:6px">🌍 80억 인구 중 단 한 명뿐인 인생입니다!</p>' : ""}
      <div style="margin-top:22px"><button class="btn" id="again">🔄 다시 태어나기</button></div>
    </div>`;
  $("again").onclick = startScreen;
}

function burnoutEnding() {
  screen.innerHTML = `
    <div class="ending">
      <div class="big">😵</div>
      <div class="event-title">멘탈이 바닥났습니다...</div>
      <p>${SEMESTERS[semester] || "졸업 직전"}에 자퇴를 결심했다. 쉬어가는 것도 인생이다.</p>
      <div class="odds">당신의 인생은 약 ${koreanNumber(1 / prob)}분의 1</div>
      <div style="margin-top:22px"><button class="btn" id="again">🔄 다시 태어나기</button></div>
    </div>`;
  $("again").onclick = startScreen;
}

startScreen();
