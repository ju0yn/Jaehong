// 🐞 오류 신고 창
// - 페이지에 data-bug-report 버튼을 두면 누를 때 신고 창이 열려요.
// - 화면에서 자바스크립트 오류가 나면 "오류가 났어요 · 신고하기" 알림이 자동으로 떠요.
// - 신고는 Firebase(erica-life) Firestore의 bugReports에 저장되고, 관리자만 볼 수 있어요 (커뮤니티 → 🛡️ 관리자 화면).
// - 페이지가 window.BugContext = () => "지금 상태 설명" 을 만들어 두면 신고에 함께 붙여요 (예: 게임 진행 상황).
(function () {
  if (window.__bugReportReady) return;
  window.__bugReportReady = true;
  const SDK = "13.4.0";
  const errors = [];   // 최근 오류 5개

  function remember(msg) {
    const line = String(msg || "").slice(0, 400);
    if (!line || errors[errors.length - 1] === line) return;
    errors.push(line);
    if (errors.length > 5) errors.shift();
    offer();
  }
  window.addEventListener("error", (e) => {
    // 다른 사이트 파일(지도 타일·광고 등)을 못 불러온 건 오류로 치지 않아요
    if (e.target && e.target !== window) return;
    remember(`${e.message} @ ${(e.filename || "").split("/").pop()}:${e.lineno}:${e.colno}`);
  }, true);
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason;
    const text = String((r && (r.stack || r.message)) || r);
    if (/firebase|gstatic|Failed to fetch|NetworkError|network/i.test(text)) return;   // 인터넷 문제는 빼요
    remember("Promise: " + text.split("\n").slice(0, 3).join(" | "));
  });

  // ---------------- 화면 ----------------
  const css = document.createElement("style");
  css.textContent = `
  .bug-offer { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 1300; display: flex; align-items: center; gap: 10px;
    background: #1d2733; color: #fff; padding: 10px 12px 10px 18px; border-radius: 999px; font-size: .9rem; box-shadow: 0 8px 24px rgba(0,0,0,.25); max-width: calc(100vw - 24px); }
  .bug-offer button { border: 0; border-radius: 999px; padding: 6px 12px; font: inherit; font-size: .85rem; cursor: pointer; }
  .bug-offer .go { background: #f59e0b; color: #1d2733; font-weight: 800; }
  .bug-offer .x { background: transparent; color: #cbd5e1; padding: 6px; }
  .bug-modal { position: fixed; inset: 0; z-index: 1400; background: rgba(15,25,40,.55); display: flex; align-items: center; justify-content: center; padding: 16px; }
  .bug-modal[hidden], .bug-offer[hidden] { display: none; }
  .bug-box { background: #fff; border-radius: 18px; width: min(480px, 100%); max-height: calc(100dvh - 32px); overflow-y: auto; padding: 22px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 20px 60px rgba(0,0,0,.3); }
  .bug-box h3 { font-size: 1.2rem; }
  .bug-box p { color: #64748b; font-size: .88rem; }
  .bug-box label { display: grid; gap: 5px; font-size: .9rem; font-weight: 700; }
  .bug-box select, .bug-box textarea { width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 10px; font: inherit; font-weight: 400; }
  .bug-box textarea { min-height: 110px; resize: vertical; }
  .bug-box .check { display: flex; gap: 6px; align-items: center; font-weight: 400; color: #475569; }
  .bug-box .check input { width: auto; }
  .bug-box details { font-size: .8rem; color: #64748b; }
  .bug-box pre { white-space: pre-wrap; background: #f8fafc; border-radius: 8px; padding: 8px; max-height: 160px; overflow: auto; font-size: .75rem; margin-top: 6px; }
  .bug-box .row { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; }
  .bug-box .msg { font-size: .88rem; font-weight: 700; }
  .bug-box .msg.ok { color: #047857; } .bug-box .msg.bad { color: #dc2626; }`;
  document.head.appendChild(css);

  const offerEl = document.createElement("div");
  offerEl.className = "bug-offer";
  offerEl.hidden = true;
  offerEl.setAttribute("role", "status");
  offerEl.innerHTML = `<span>⚠️ 오류가 생긴 것 같아요</span><button class="go" type="button">🐞 신고하기</button><button class="x" type="button" aria-label="닫기">✕</button>`;
  const modal = document.createElement("div");
  modal.className = "bug-modal";
  modal.hidden = true;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "bugTitle");
  modal.innerHTML = `
    <form class="bug-box">
      <h3 id="bugTitle">🐞 오류 신고</h3>
      <p>이상한 점을 알려 주시면 고칠게요. 로그인 없이 보낼 수 있고, 누가 보냈는지는 남지 않아요.</p>
      <label>어떤 문제인가요?
        <select name="kind">
          <option value="stuck">화면이 멈췄어요 / 진행이 안 돼요</option>
          <option value="text">문장이 이상하거나 오타가 있어요</option>
          <option value="number">숫자·계산이 이상해요</option>
          <option value="button">버튼이 안 눌려요</option>
          <option value="design">화면이 깨져 보여요</option>
          <option value="idea">이렇게 바꾸면 좋겠어요</option>
          <option value="etc">기타</option>
        </select>
      </label>
      <label>자세히 알려 주세요
        <textarea name="text" maxlength="1000" placeholder="예) 27살 취업 준비 중에 '면접 보기'를 눌렀더니 화면이 하얗게 됐어요" required></textarea>
      </label>
      <label class="check"><input type="checkbox" name="withState" checked> 지금 화면 상태와 오류 기록을 함께 보내기</label>
      <details><summary>함께 보내는 내용 보기</summary><pre class="bug-ctx"></pre></details>
      <div class="msg" aria-live="polite"></div>
      <div class="row">
        <button type="button" class="btn gray" data-close>닫기</button>
        <button type="submit" class="btn">보내기</button>
      </div>
    </form>`;
  document.body.append(offerEl, modal);
  const formEl = modal.querySelector("form");
  const msgEl = modal.querySelector(".msg");

  let offered = false;
  function offer() {
    if (offered || !modal.hidden) return;
    offered = true;   // 한 번만 (계속 뜨면 귀찮으니까)
    offerEl.hidden = false;
    setTimeout(() => (offerEl.hidden = true), 15000);
  }
  offerEl.querySelector(".go").onclick = () => { offerEl.hidden = true; open(); };
  offerEl.querySelector(".x").onclick = () => (offerEl.hidden = true);

  function context() {
    let page = "";
    try { page = typeof window.BugContext === "function" ? String(window.BugContext() || "") : ""; } catch (e) { page = "(상태를 읽지 못함: " + e.message + ")"; }
    return [
      "주소: " + location.pathname.split("/").pop() + location.hash,
      "화면: " + window.innerWidth + "x" + window.innerHeight,
      page && "상태:\n" + page,
      errors.length && "최근 오류:\n" + errors.join("\n"),
    ].filter(Boolean).join("\n").slice(0, 6000);
  }
  function open() {
    msgEl.textContent = "";
    msgEl.className = "msg";
    modal.querySelector(".bug-ctx").textContent = context();
    modal.hidden = false;
    formEl.text.focus();
  }
  function close() { modal.hidden = true; }
  modal.querySelector("[data-close]").onclick = close;
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-bug-report]")) { e.preventDefault(); open(); } });
  window.openBugReport = open;

  // ---------------- 보내기 ----------------
  let fb = null;
  async function firebase() {
    if (fb) return fb;
    if (!window.FIREBASE_CONFIG) throw new Error("no-config");
    const [appSdk, fs, au] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-firestore.js`),
      import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-auth.js`),
    ]);
    const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(window.FIREBASE_CONFIG);
    const auth = au.getAuth(app);
    await auth.authStateReady();
    if (!auth.currentUser) await au.signInAnonymously(auth);   // 로그인 없이도 보낼 수 있게 (익명)
    fb = { fs, db: fs.getFirestore(app), auth };
    return fb;
  }
  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = formEl.text.value.trim();
    if (!text) return;
    const btn = formEl.querySelector("button[type=submit]");
    btn.disabled = true;
    msgEl.className = "msg";
    msgEl.textContent = "보내는 중…";
    const report = {
      page: (location.pathname.split("/").pop() || "index.html").slice(0, 60),
      kind: formEl.kind.value,
      text: text.slice(0, 1000),
      context: formEl.withState.checked ? context() : "",
      ua: navigator.userAgent.slice(0, 300),
    };
    try {
      const { fs, db, auth } = await firebase();
      const b = fs.writeBatch(db);
      b.set(fs.doc(fs.collection(db, "bugReports")), { ...report, uid: auth.currentUser.uid, createdAt: fs.serverTimestamp() });
      b.set(fs.doc(db, "users", auth.currentUser.uid), { lastWrite: fs.serverTimestamp() }, { merge: true });   // 도배 방지
      await b.commit();
      msgEl.className = "msg ok";
      msgEl.textContent = "✅ 보냈어요! 알려 주셔서 고마워요.";
      formEl.text.value = "";
      setTimeout(close, 1800);
    } catch (err) {
      console.error("오류 신고 실패", err);
      msgEl.className = "msg bad";
      msgEl.textContent = String(err.code || err).includes("permission")
        ? "⚠️ 너무 빨리 연달아 보냈거나 서버 규칙이 아직 준비되지 않았어요. 10초 뒤 다시 시도해 주세요."
        : "⚠️ 보내지 못했어요. 인터넷 연결을 확인해 주세요. (내용은 그대로 남아 있어요)";
    } finally { btn.disabled = false; }
  });
})();
