// ⏰ 공부 알람
//  - "공부 N분 뒤": 타이머가 N분을 넘기는 순간 울려요 (공부할 때마다 다시 울림)
//  - "시각 지정": 정한 시각(예: 23:30)에 울려요 (한 번만 / 매일)
// 알람 목록과 소리 설정은 이 브라우저(localStorage)에 저장돼요.
(function () {
  const T = window.StudyTimer;
  const KEY = "erica-study-alarms";
  const OPT_KEY = "erica-study-alarm-opt";
  const $ = (id) => document.getElementById(id);

  let alarms = [];
  try { alarms = JSON.parse(localStorage.getItem(KEY) || "[]").filter((a) => a && (a.type === "after" || a.type === "at")); } catch (e) { alarms = []; }
  let opt = { sound: "beep", pause: false };
  try { opt = Object.assign(opt, JSON.parse(localStorage.getItem(OPT_KEY) || "{}")); } catch (e) { /* 기본값 */ }

  const save = () => localStorage.setItem(KEY, JSON.stringify(alarms));
  const saveOpt = () => localStorage.setItem(OPT_KEY, JSON.stringify(opt));
  const pad = (n) => String(n).padStart(2, "0");
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function left(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (h) return `${h}시간 ${m}분`;
    if (m >= 10) return `${m}분`;
    return `${m}:${pad(sec)}`;
  }
  function label(a) {
    if (a.type === "after") {
      const h = Math.floor(a.min / 60), m = a.min % 60;
      return `공부 ${h ? `${h}시간 ` : ""}${m ? `${m}분` : ""}`.trim() + " 뒤";
    }
    const [hh, mm] = a.time.split(":").map(Number);
    const ampm = hh < 12 ? "오전" : "오후";
    return `${ampm} ${hh % 12 || 12}:${pad(mm)}`;
  }
  // 오늘(또는 내일) 그 시각까지 남은 시간
  function nextAt(a, now = new Date()) {
    const [hh, mm] = a.time.split(":").map(Number);
    const t = new Date(now);
    t.setHours(hh, mm, 0, 0);
    if (t <= now) t.setDate(t.getDate() + 1);
    return t;
  }

  // ---------------- 화면 ----------------
  let mode = "after";
  function renderForm() {
    document.querySelectorAll("#alarmTabs button").forEach((b) => b.classList.toggle("on", b.dataset.mode === mode));
    $("alarmAfter").hidden = mode !== "after";
    $("alarmAt").hidden = mode !== "at";
  }
  document.querySelectorAll("#alarmTabs button").forEach((b) => (b.onclick = () => { mode = b.dataset.mode; renderForm(); }));
  document.querySelectorAll("#alarmAfter [data-min]").forEach((b) => (b.onclick = () => { $("alarmMin").value = b.dataset.min; addAfter(); }));

  function addAfter() {
    const min = Math.round(Number($("alarmMin").value));
    if (!(min >= 1 && min <= 720)) return T.toast("1분에서 720분 사이로 정해 주세요");
    if (alarms.some((a) => a.type === "after" && a.min === min)) return T.toast("이미 있는 알람이에요");
    alarms.push({ id: uid(), type: "after", min, on: true });
    alarms.sort(order);
    save();
    renderList();
    if (T.active && T.elapsed >= min * 60000) T.toast(`이번 공부는 이미 ${min}분이 지났어요. 다음 공부부터 울려요`);
    else T.toast(`⏰ 타이머가 ${min}분이 되면 알려 드릴게요`);
  }
  function addAt() {
    const time = $("alarmTime").value;
    if (!/^\d{2}:\d{2}$/.test(time)) return T.toast("시각을 골라 주세요");
    const repeat = $("alarmRepeat").value === "daily";
    if (alarms.some((a) => a.type === "at" && a.time === time)) return T.toast("이미 있는 알람이에요");
    const a = { id: uid(), type: "at", time, repeat, on: true };
    alarms.push(a);
    alarms.sort(order);
    save();
    renderList();
    T.toast(`⏰ ${label(a)} 알람을 맞췄어요 (${left(nextAt(a) - new Date())} 뒤)`);
  }
  function order(a, b) {
    if (a.type !== b.type) return a.type === "after" ? -1 : 1;
    return a.type === "after" ? a.min - b.min : a.time.localeCompare(b.time);
  }
  $("alarmAddAfter").onclick = addAfter;
  $("alarmMin").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) addAfter(); });
  $("alarmAddAt").onclick = addAt;

  function status(a) {
    if (!a.on) return "꺼짐";
    if (a.type === "after") {
      if (!T.active) return "타이머를 시작하면 재기 시작해요";
      const rest = a.min * 60000 - T.elapsed;
      if (rest <= 0) return "이번 공부에서는 울렸어요";
      return `${left(rest)} 남음${T.running ? "" : " (일시정지)"}`;
    }
    return `${left(nextAt(a) - new Date())} 뒤${a.repeat ? " · 매일" : ""}`;
  }

  function renderList() {
    const ul = $("alarmList");
    if (!alarms.length) {
      ul.innerHTML = '<li class="empty">맞춰 둔 알람이 없어요</li>';
      return;
    }
    ul.innerHTML = alarms.map((a) => `
      <li class="${a.on ? "" : "off"}" data-id="${a.id}">
        <span class="al-icon">${a.type === "after" ? "⏱️" : "🕰️"}</span>
        <span class="al-main"><b>${label(a)}</b><small class="al-status"></small></span>
        <label class="switch" title="켜기/끄기"><input type="checkbox" ${a.on ? "checked" : ""} aria-label="${label(a)} 알람 켜기"><span></span></label>
        <button class="del" aria-label="${label(a)} 알람 삭제">삭제</button>
      </li>`).join("");
    ul.querySelectorAll("li[data-id]").forEach((li) => {
      const a = alarms.find((x) => x.id === li.dataset.id);
      li.querySelector("input").onchange = (e) => { a.on = e.target.checked; save(); renderList(); };
      li.querySelector(".del").onclick = () => { alarms = alarms.filter((x) => x !== a); save(); renderList(); };
    });
    updateStatus();
  }
  function updateStatus() {
    $("alarmList").querySelectorAll("li[data-id]").forEach((li) => {
      const a = alarms.find((x) => x.id === li.dataset.id);
      if (a) li.querySelector(".al-status").textContent = status(a);
    });
  }

  // 소리 고르기 · 미리 듣기 · 울릴 때 타이머 멈추기 · 브라우저 알림
  $("alarmSound").value = opt.sound;
  $("alarmSound").onchange = () => { opt.sound = $("alarmSound").value; saveOpt(); playOnce(opt.sound); };
  $("alarmTest").onclick = () => playOnce(opt.sound);
  $("alarmPause").checked = !!opt.pause;
  $("alarmPause").onchange = () => { opt.pause = $("alarmPause").checked; saveOpt(); };
  const notifyBtn = $("alarmNotify");
  function renderNotify() {
    if (!("Notification" in window)) { notifyBtn.hidden = true; return; }
    const p = Notification.permission;
    notifyBtn.textContent = p === "granted" ? "🔔 다른 탭에서도 알림 켜짐" : p === "denied" ? "🔕 브라우저에서 알림이 막혀 있어요" : "🔔 다른 탭에 있어도 알림 받기";
    notifyBtn.disabled = p !== "default";
  }
  notifyBtn.onclick = () => Notification.requestPermission().then(renderNotify);
  renderNotify();

  // ---------------- 소리 ----------------
  const SOUNDS = {
    // [주파수, 시작(초), 길이(초), 모양]
    beep: { every: 1.0, notes: [[880, 0, 0.12, "square"], [880, 0.2, 0.12, "square"], [880, 0.4, 0.12, "square"]], vol: 0.12 },
    chime: { every: 2.2, notes: [[659, 0, 0.9, "sine"], [784, 0.3, 0.9, "sine"], [1047, 0.6, 1.4, "sine"]], vol: 0.35 },
    soft: { every: 2.6, notes: [[523, 0, 1.6, "triangle"], [659, 0, 1.6, "triangle"], [784, 0, 1.8, "triangle"]], vol: 0.18 },
    bell: { every: 1.6, notes: [[1318, 0, 1.2, "sine"], [1976, 0, 0.6, "sine"], [1318, 0.5, 1.2, "sine"]], vol: 0.25 },
  };
  function playOnce(name) {
    const ctx = T.audio();
    if (!ctx) return;
    const s = SOUNDS[name] || SOUNDS.beep;
    const t0 = ctx.currentTime + 0.02;
    s.notes.forEach(([f, at, len, type]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(s.vol, t0 + at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + at);
      o.stop(t0 + at + len + 0.05);
    });
  }

  // ---------------- 울리기 ----------------
  let ringing = null;   // { loop, stop }
  function ring(a, text) {
    stopRing();
    if (opt.pause && a.type === "after") T.pause();
    const s = SOUNDS[opt.sound] || SOUNDS.beep;
    playOnce(opt.sound);
    const loop = setInterval(() => playOnce(opt.sound), s.every * 1000);
    ringing = { loop, stop: setTimeout(stopRing, 60000) };   // 1분 동안 울리고 저절로 멈춰요
    $("alarmRingText").textContent = text;
    $("alarmRingSub").textContent = a.type === "after"
      ? (opt.pause ? "타이머를 잠시 멈췄어요. 쉬었다가 다시 시작하세요." : "타이머는 계속 재고 있어요.")
      : new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
    // 새로고침 뒤 한 번도 누르지 않았으면 브라우저가 소리를 막아요
    const ctx = T.audio();
    if (!ctx || ctx.state !== "running") $("alarmRingSub").textContent += " 🔇 소리가 안 나면 화면을 한 번 눌러 주세요.";
    $("alarmRing").hidden = false;
    $("alarmStop").focus();
    if (document.hidden && "Notification" in window && Notification.permission === "granted") {
      try { new Notification("⏰ ERICA LIFE 공부 알람", { body: text, icon: "favicon.svg", tag: "erica-study-alarm" }); } catch (e) { /* 일부 모바일은 지원 안 함 */ }
    }
    document.title = "⏰ " + text;
  }
  function stopRing() {
    if (!ringing) return;
    clearInterval(ringing.loop);
    clearTimeout(ringing.stop);
    ringing = null;
    $("alarmRing").hidden = true;
    if (!T.running) document.title = T.baseTitle;
  }
  let snoozed = [];   // 5분 뒤 다시 울릴 알람
  $("alarmStop").onclick = stopRing;
  $("alarmSnooze").onclick = () => {
    const text = $("alarmRingText").textContent;
    stopRing();
    snoozed.push({ at: Date.now() + 5 * 60000, text });
    T.toast("😴 5분 뒤에 다시 알려 드릴게요");
  };
  document.addEventListener("keydown", (e) => { if (ringing && e.key === "Escape") stopRing(); });

  // ---------------- 시간 확인 (1초마다) ----------------
  // 직전 확인 때와 지금 사이에 알람 시점을 '지나갔는지'로 판단해요.
  // → 새로고침 직후에는 이미 지난 알람이 다시 울리지 않고, 탭이 백그라운드라 확인이 늦어도 놓치지 않아요.
  let prevElapsed = T.elapsed;
  let prevNow = Date.now();
  function check() {
    const now = Date.now();
    const el = T.elapsed;
    if (el < prevElapsed) prevElapsed = 0;   // 종료 후 새 공부 시작
    alarms.forEach((a) => {
      if (!a.on) return;
      if (a.type === "after") {
        const ms = a.min * 60000;
        if (T.running && prevElapsed < ms && el >= ms) ring(a, `${label(a).replace(" 뒤", "")} 완료! 수고했어요 👏`);
      } else {
        const [hh, mm] = a.time.split(":").map(Number);
        const target = new Date(now);
        target.setHours(hh, mm, 0, 0);
        const t = target.getTime();
        if (prevNow < t && now >= t && now - t < 5 * 60000) {
          ring(a, `${label(a)} 알람이에요`);
          if (!a.repeat) { a.on = false; save(); renderList(); }
        }
      }
    });
    snoozed = snoozed.filter((s) => {
      if (now < s.at) return true;
      ring({ type: "at" }, s.text);
      return false;
    });
    prevElapsed = el;
    prevNow = now;
    updateStatus();
  }
  setInterval(check, 1000);
  document.addEventListener("studytimer", (e) => {
    if (e.detail.type === "stop") prevElapsed = 0;
    updateStatus();
  });

  renderForm();
  renderList();
})();
