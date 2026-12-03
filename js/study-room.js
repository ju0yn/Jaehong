// 👥 같이 공부하기 (열품타처럼 방에 모여서 서로의 공부 시간을 실시간으로 봐요)
//
// 저장 구조 (Firebase erica-life 프로젝트, 커뮤니티와 같은 구글 로그인)
//   studyRooms/{초대코드 6자리} = {
//     name, desc, tag, max, public, owner, createdAt,
//     people: { <uid>: { nick, subject, msg, base, run, at, seen } }
//   }
//   - base: 오늘 공부한 시간(ms, 저장한 순간 기준)   run: 지금 재는 중인지
//   - at·seen: 서버 시각. 보는 사람은 base + (지금 - at)으로 실시간 시간을 계산해요.
//   - 90초마다 seen을 새로 써요. 4분 넘게 소식이 없으면 '자리 비움'으로 보여요.
// 공개 방은 목록에 보이고, 비공개 방은 초대 코드(링크)를 아는 사람만 들어올 수 있어요.
// 서버 쪽 확인은 firestore.rules 의 studyRooms 부분이 해요.

const SDK = "13.4.0";
const box = document.getElementById("roomBox");
const T = window.StudyTimer;
const ROOM_KEY = "erica-study-room";
const ONLINE_MS = 4 * 60 * 1000;   // 이 시간 넘게 소식이 없으면 자리 비움
const TAGS = ["시험기간", "전공", "자격증", "토익·어학", "과제", "공시·취준", "새벽", "자유"];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
function hms(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}
function hm(ms) {
  const m = Math.floor(Math.max(0, ms) / 60000);
  return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간 ${m % 60}분`;
}
function colorOf(text) {
  let h = 0;
  for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) % 360;
  return `hsl(${h} 60% 45%)`;
}
const toast = (m) => T.toast(m);

if (!window.FIREBASE_CONFIG) {
  box.innerHTML = `<p class="empty">Firebase 설정이 없어서 같이 공부하기를 쓸 수 없어요.</p>`;
} else {
  box.innerHTML = `<p class="empty">같이 공부하는 방을 불러오는 중이에요…</p>`;
  init().catch((e) => {
    console.error("같이 공부하기 연결 실패", e);
    box.innerHTML = `<p class="empty">⚠️ 서버에 연결하지 못했어요. 새로고침해 주세요. (학교·회사 와이파이에서 막혀 있을 수도 있어요)</p>`;
  });
}

async function init() {
  const [appSdk, fs, au] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-auth.js`),
  ]);
  const { getFirestore, collection, doc, query, where, limit, onSnapshot, getDoc, setDoc, updateDoc,
    deleteDoc, deleteField, writeBatch, serverTimestamp } = fs;
  const { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, onAuthStateChanged } = au;

  // ERICAi도 같은 Firebase 앱을 쓰므로, 이미 만들어져 있으면 그걸 써요
  const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(window.FIREBASE_CONFIG);
  const db = getFirestore(app);
  const auth = getAuth(app);

  const S = {
    user: null, nick: "", authReady: false,
    rooms: [], roomsReady: false,
    roomId: null, room: null, roomErr: "",
    view: "list",        // list | create
    skew: 0,             // 서버 시각 - 내 컴퓨터 시각
  };
  const serverNow = () => Date.now() + S.skew;
  // 초대 링크(study.html#room=ABC123)로 들어왔거나, 로그인 전에 입장을 눌렀을 때 들어갈 방
  let pendingCode = null;
  let pendingCodeFromLink = false;
  const linked = location.hash.match(/room=([A-Za-z0-9]{6})/);
  if (linked) { pendingCode = linked[1].toUpperCase(); pendingCodeFromLink = true; }
  let myMsg = "";   // 내 한마디
  const ms = (t) => (t && t.toMillis ? t.toMillis() : null);

  // ---------------- 로그인 ----------------
  onAuthStateChanged(auth, async (u) => {
    // ERICAi가 만드는 익명 로그인은 '로그인 안 함'으로 봐요 (방에는 구글 로그인으로만)
    const user = u && !u.isAnonymous ? u : null;
    const changed = (user && user.uid) !== (S.user && S.user.uid);
    S.user = user;
    S.authReady = true;
    if (user && changed) {
      try {
        const d = await getDoc(doc(db, "users", user.uid));
        S.nick = (d.exists() && d.data().nick) || "";
      } catch (e) { S.nick = ""; }
      const want = pendingCode || localStorage.getItem(ROOM_KEY);
      pendingCode = null;
      if (want && !S.roomId) enter(want, { quiet: !pendingCodeFromLink });
    }
    if (!user && S.roomId) closeRoom(false);
    render();
  });
  async function signIn() {
    const provider = new GoogleAuthProvider();
    try { await signInWithPopup(auth, provider); }
    catch (e) {
      if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) await signInWithRedirect(auth, provider);
      else if (!(e && e.code === "auth/popup-closed-by-user")) { console.error(e); toast("로그인하지 못했어요"); }
    }
  }
  async function ensureNick() {
    if (S.nick) return S.nick;
    const n = (prompt("방에서 보일 닉네임을 정해 주세요 (최대 10자, 커뮤니티와 같이 써요)") || "").trim().slice(0, 10);
    if (!n) return "";
    await setDoc(doc(db, "users", S.user.uid), { nick: n }, { merge: true });
    S.nick = n;
    return n;
  }

  // ---------------- 공개 방 목록 (실시간) ----------------
  onSnapshot(query(collection(db, "studyRooms"), where("public", "==", true), limit(80)), (snap) => {
    S.rooms = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
    S.roomsReady = true;
    if (S.view === "list" && !S.roomId) render();
  }, (err) => {
    console.error(err);
    S.roomsReady = true;
    S.roomErr = String(err.code || err).includes("permission")
      ? "서버 규칙이 아직 같이 공부하기를 허용하지 않아요. (관리자: firestore.rules를 Firebase 콘솔에 다시 게시해 주세요)"
      : "방 목록을 불러오지 못했어요.";
    render();
  });

  // ---------------- 내 자리 ----------------
  function seat() {
    return {
      nick: S.nick || "익명",
      subject: T.active ? T.subject.slice(0, 30) : "",
      msg: myMsg,
      base: Math.round(Math.min(T.todayMs(), 2 * 86400000)),
      run: T.running,
      at: serverTimestamp(),
      seen: serverTimestamp(),
    };
  }
  let lastPush = 0;
  let pushTimer = null;
  async function push() {
    if (!S.user || !S.roomId) return;
    clearTimeout(pushTimer);
    lastPush = Date.now();
    const sent = Date.now();
    try {
      await updateDoc(doc(db, "studyRooms", S.roomId), { [`people.${S.user.uid}`]: seat() });
      S.sentAt = sent;
    } catch (e) {
      console.error(e);
      if (String(e.code).includes("permission")) toast("⚠️ 방 정보를 저장하지 못했어요 (방이 꽉 찼거나 사라졌을 수 있어요)");
    }
  }
  // 타이머를 누를 때마다 바로 알려 줘요 (1초 안에 여러 번 누르면 한 번만)
  function pushSoon() {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(push, Math.max(0, 1000 - (Date.now() - lastPush)));
  }
  document.addEventListener("studytimer", pushSoon);
  setInterval(() => { if (S.roomId) push(); }, 90 * 1000);   // 90초마다 "아직 있어요" (Firestore 무료 쓰기 한도를 아끼려고 너무 자주 쓰지 않아요)
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S.roomId && Date.now() - lastPush > 20000) push(); });

  // ---------------- 방 들어가기 · 나가기 ----------------
  let unRoom = null;
  async function enter(code, { quiet = false } = {}) {
    code = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!/^[A-Z2-9]{6}$/.test(code)) { if (!quiet) toast("초대 코드는 영어·숫자 6자리예요"); return; }
    if (!S.user) { pendingCode = code; pendingCodeFromLink = !quiet; await signIn(); return; }
    if (!(await ensureNick())) return;
    let snap;
    try { snap = await getDoc(doc(db, "studyRooms", code)); }
    catch (e) { console.error(e); toast("방을 불러오지 못했어요"); return; }
    if (!snap.exists()) {
      if (!quiet) toast("없는 방이에요. 코드를 다시 확인해 주세요");
      if (localStorage.getItem(ROOM_KEY) === code) localStorage.removeItem(ROOM_KEY);
      return;
    }
    const r = snap.data();
    const people = r.people || {};
    if (!people[S.user.uid] && Object.keys(people).length >= r.max) { toast(`방이 꽉 찼어요 (${r.max}명)`); return; }
    if (S.roomId && S.roomId !== code) await leave(false);
    myMsg = (people[S.user.uid] && people[S.user.uid].msg) || "";
    S.roomId = code;
    S.room = { id: code, ...r };
    localStorage.setItem(ROOM_KEY, code);
    await push();
    if (unRoom) unRoom();
    unRoom = onSnapshot(doc(db, "studyRooms", code), (d) => {
      if (!d.exists()) { toast("방이 사라졌어요"); closeRoom(true); render(); return; }
      S.room = { id: d.id, ...d.data({ serverTimestamps: "estimate" }) };
      // 내가 방금 쓴 서버 시각으로 내 컴퓨터 시계가 얼마나 틀린지 계산
      if (!d.metadata.hasPendingWrites && S.sentAt) {
        const mine = d.data().people && d.data().people[S.user.uid];
        const at = mine && ms(mine.at);
        if (at) { S.skew = at - (S.sentAt + Date.now()) / 2; S.sentAt = 0; }
      }
      if (S.user && S.room.people && !S.room.people[S.user.uid] && S.roomId) {
        // 방장이 정리했거나 다른 기기에서 나갔으면 다시 앉아요
        push();
      }
      render();
    }, (err) => { console.error(err); toast("방 연결이 끊겼어요"); });
    if (!quiet) toast(`🙌 '${r.name}' 방에 들어왔어요`);
    history.replaceState(null, "", location.pathname + location.search);
    render();
    if (!quiet) box.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function closeRoom(forget) {
    if (unRoom) unRoom();
    unRoom = null;
    S.roomId = null;
    S.room = null;
    if (forget) localStorage.removeItem(ROOM_KEY);
  }
  async function leave(rerender = true) {
    const id = S.roomId;
    closeRoom(true);
    if (id && S.user) {
      try { await updateDoc(doc(db, "studyRooms", id), { [`people.${S.user.uid}`]: deleteField() }); }
      catch (e) { console.error(e); }
    }
    if (rerender) render();
  }

  // ---------------- 방 만들기 ----------------
  function newCode() {
    const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const r = crypto.getRandomValues(new Uint32Array(6));
    return [...r].map((x) => A[x % A.length]).join("");
  }
  async function create(form) {
    const name = form.name.value.trim();
    if (!name) { toast("방 이름을 적어 주세요"); form.name.focus(); return; }
    if (!(await ensureNick())) return;
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    const base = {
      name: name.slice(0, 20),
      desc: form.desc.value.trim().slice(0, 60),
      tag: TAGS.includes(form.tag.value) ? form.tag.value : "자유",
      max: Math.min(50, Math.max(2, Math.round(Number(form.max.value) || 20))),
      public: form.public.checked,
      owner: S.user.uid,
      createdAt: serverTimestamp(),
    };
    for (let tries = 0; tries < 3; tries++) {
      const code = newCode();
      const b = writeBatch(db);
      b.set(doc(db, "studyRooms", code), { ...base, people: { [S.user.uid]: seat() } });
      b.set(doc(db, "users", S.user.uid), { lastWrite: serverTimestamp() }, { merge: true });   // 방 만들기 도배 방지
      try {
        await b.commit();
        S.view = "list";
        await enter(code, { quiet: true });
        toast(base.public ? "🎉 방을 만들었어요! 목록에 공개돼요" : `🎉 비공개 방을 만들었어요. 초대 코드: ${code}`);
        return;
      } catch (e) {
        console.error(e);
        if (tries === 2 || !String(e.code).includes("permission")) {
          toast("⚠️ 방을 만들지 못했어요. 잠시 후 다시 시도해 주세요 (10초 안에 연달아 만들 수 없어요)");
        }
      }
    }
    btn.disabled = false;
  }

  async function removeRoom() {
    if (!S.room || !confirm(`'${S.room.name}' 방을 없앨까요? 들어와 있는 사람들도 모두 나가게 돼요.`)) return;
    const id = S.roomId;
    closeRoom(true);
    try { await deleteDoc(doc(db, "studyRooms", id)); toast("방을 없앴어요"); }
    catch (e) { console.error(e); toast("방을 없애지 못했어요"); }
    render();
  }
  // 방장: 하루 넘게 자리를 비운 사람 정리
  async function sweep() {
    const old = Object.entries(S.room.people || {}).filter(([uid, p]) => uid !== S.user.uid && serverNow() - (ms(p.seen) || 0) > 6 * 3600 * 1000);
    if (!old.length) return toast("정리할 사람이 없어요");
    const upd = {};
    old.forEach(([uid]) => (upd[`people.${uid}`] = deleteField()));
    try { await updateDoc(doc(db, "studyRooms", S.roomId), upd); toast(`${old.length}명을 정리했어요`); }
    catch (e) { console.error(e); toast("정리하지 못했어요"); }
  }

  // ---------------- 계산 ----------------
  const todayStr = (t) => new Date(t).toDateString();
  function live(p) {
    const at = ms(p.at) || serverNow();
    const seen = ms(p.seen) || at;
    const online = serverNow() - seen < ONLINE_MS;
    // 어제 기록이면 오늘은 0부터
    if (todayStr(at - S.skew) !== todayStr(Date.now())) return { time: 0, online, studying: false };
    let time = p.base || 0;
    if (p.run) time += Math.max(0, (online ? serverNow() : seen) - at);
    return { time, online, studying: p.run && online };
  }
  function roomStats(r) {
    const ps = Object.values(r.people || {}).map(live);
    return {
      online: ps.filter((p) => p.online).length,
      studying: ps.filter((p) => p.studying).length,
      total: ps.reduce((a, p) => a + p.time, 0),
      lastSeen: Math.max(0, ...Object.values(r.people || {}).map((p) => ms(p.seen) || 0)),
    };
  }

  // ---------------- 화면 ----------------
  function head() {
    if (!S.authReady) return "";
    return S.user
      ? `<div class="room-me">😀 <b>${esc(S.nick || "닉네임 없음")}</b> <button class="link" data-act="nick">닉네임 바꾸기</button> · <button class="link" data-act="logout">로그아웃</button></div>`
      : `<button class="btn small" data-act="login">G 구글로 로그인</button>`;
  }

  function renderList() {
    const rooms = S.rooms
      .map((r) => ({ r, st: roomStats(r) }))
      // 3일 넘게 아무도 오지 않은 방은 목록에서 숨겨요
      .filter(({ st, r }) => serverNow() - (st.lastSeen || ms(r.createdAt) || 0) < 3 * 86400000)
      .sort((a, b) => b.st.studying - a.st.studying || b.st.online - a.st.online || b.st.lastSeen - a.st.lastSeen);
    const list = !S.roomsReady ? `<p class="empty">방 목록을 불러오는 중…</p>`
      : S.roomErr ? `<p class="empty">⚠️ ${esc(S.roomErr)}</p>`
      : !rooms.length ? `<p class="empty">아직 열린 방이 없어요. 첫 방을 만들어 보세요! 🙌</p>`
      : `<ul class="room-list">${rooms.map(({ r, st }) => `
          <li>
            <div class="rl-main">
              <div class="rl-title"><span class="tag">${esc(r.tag)}</span><b>${esc(r.name)}</b></div>
              ${r.desc ? `<p>${esc(r.desc)}</p>` : ""}
              <small>${st.studying ? `<span class="dot on"></span>공부 중 ${st.studying}명 · ` : ""}접속 ${st.online}명 · 정원 ${r.max}명 · 오늘 함께 ${hm(st.total)}</small>
            </div>
            <button class="btn small" data-join="${esc(r.id)}">입장</button>
          </li>`).join("")}</ul>`;
    return `
      <div class="card-head">
        <h3>👥 같이 공부하기</h3>
        ${head()}
      </div>
      <p class="page-sub room-sub">방에 들어가서 타이머를 켜면, 같은 방 사람들에게 내 공부 시간이 실시간으로 보여요. 열품타처럼 서로 자극받으며 공부해요!</p>
      <div class="room-actions">
        <button class="btn" data-act="create">＋ 방 만들기</button>
        <form class="code-form" data-form="code">
          <input name="code" maxlength="6" placeholder="초대 코드" aria-label="초대 코드" autocomplete="off">
          <button class="btn gray">입장</button>
        </form>
      </div>
      ${list}`;
  }

  function renderCreate() {
    return `
      <div class="card-head"><h3>＋ 공부방 만들기</h3>${head()}</div>
      <form class="room-form" data-form="create">
        <label>방 이름 <input name="name" maxlength="20" placeholder="예: 기말 D-7 같이 달려요" required></label>
        <label>한 줄 소개 <small>(선택)</small> <input name="desc" maxlength="60" placeholder="예: 매일 밤 10시~2시, 캠 없이 타이머만!"></label>
        <div class="rf-row">
          <label>주제 <select name="tag">${TAGS.map((t) => `<option>${t}</option>`).join("")}</select></label>
          <label>정원 <input name="max" type="number" min="2" max="50" value="20"></label>
        </div>
        <label class="check"><input type="checkbox" name="public" checked> 목록에 공개 (끄면 초대 코드를 아는 사람만 들어와요)</label>
        <div class="room-actions">
          <button class="btn" type="submit">만들기</button>
          <button class="btn gray" type="button" data-act="back">취소</button>
        </div>
      </form>`;
  }

  function renderRoom() {
    const r = S.room;
    const me = S.user.uid;
    const people = Object.entries(r.people || {}).map(([uid, p]) => ({ uid, p, ...live(p) }));
    const ranked = people.filter((x) => x.time > 0).sort((a, b) => b.time - a.time);
    const rank = new Map(ranked.map((x, i) => [x.uid, i]));
    people.sort((a, b) => (b.online - a.online) || (b.studying - a.studying) || (b.time - a.time));
    const st = roomStats(r);
    const link = `${location.origin}${location.pathname}#room=${r.id}`;
    const medal = ["🥇", "🥈", "🥉"];
    const stale = r.owner === me && people.some((x) => x.uid !== me && serverNow() - (ms(x.p.seen) || 0) > 6 * 3600 * 1000);
    return `
      <div class="card-head">
        <h3>👥 <span class="tag">${esc(r.tag)}</span> ${esc(r.name)}</h3>
        ${head()}
      </div>
      ${r.desc ? `<p class="page-sub room-sub">${esc(r.desc)}</p>` : ""}
      <div class="room-bar">
        <span>🟢 공부 중 <b data-live="studying">${st.studying}</b>명 · 접속 ${st.online}/${r.max}명 · 오늘 함께 <b data-live="total">${hm(st.total)}</b></span>
        <span class="room-bar-btns">
          <button class="chip" data-act="copy" data-link="${esc(link)}">🔗 초대 코드 <b>${esc(r.id)}</b> 복사</button>
          ${stale ? `<button class="chip" data-act="sweep">🧹 오래 비운 자리 정리</button>` : ""}
          ${r.owner === me ? `<button class="chip danger" data-act="remove">방 없애기</button>` : ""}
          <button class="chip" data-act="leave">🚪 나가기</button>
        </span>
      </div>
      <form class="msg-form" data-form="msg">
        <input name="msg" maxlength="40" value="${esc(myMsg)}" placeholder="💬 한마디 (예: 오늘 유기화학 끝낸다🔥)" aria-label="한마디">
        <button class="btn small gray">남기기</button>
      </form>
      ${T.active ? "" : `<p class="room-hint">⬆️ 위 타이머에서 과목을 적고 <b>시작</b>을 누르면 방 사람들에게 공부 중으로 보여요.</p>`}
      <ul class="seats">${people.map((x) => `
        <li class="seat ${x.studying ? "studying" : x.online ? "rest" : "away"} ${x.uid === me ? "me" : ""}" data-uid="${esc(x.uid)}">
          <span class="medal">${rank.has(x.uid) && rank.get(x.uid) < 3 ? medal[rank.get(x.uid)] : ""}</span>
          <span class="avatar" style="background:${colorOf(x.p.nick)}">${esc([...String(x.p.nick || "?")][0])}</span>
          <b class="nick">${esc(x.p.nick)}${x.uid === me ? ' <small class="me-tag">나</small>' : ""}${x.uid === r.owner ? ' <small title="방장">👑</small>' : ""}</b>
          <span class="state">${x.studying ? "● 공부 중" : x.online ? "쉬는 중" : "자리 비움"}</span>
          <span class="time" data-time>${hms(x.time)}</span>
          <small class="subj">${x.p.subject ? `📖 ${esc(x.p.subject)}` : "&nbsp;"}</small>
          ${x.p.msg ? `<small class="msg">“${esc(x.p.msg)}”</small>` : ""}
        </li>`).join("")}
      </ul>`;
  }

  // 다시 그려도 입력하던 글자·커서는 그대로 (다른 사람 소식이 올 때마다 화면을 새로 그려요)
  let lastView = "";
  function render() {
    const view = S.roomId && S.room && S.user ? "room:" + S.roomId : S.view === "create" && S.user ? "create" : "list";
    const keep = {};
    if (view === lastView) box.querySelectorAll("input[name], select[name]").forEach((i) => (keep[i.name] = i.type === "checkbox" ? i.checked : i.value));
    const act = document.activeElement;
    const focus = box.contains(act) && act.name ? { name: act.name, a: act.selectionStart, b: act.selectionEnd } : null;
    box.innerHTML = view.startsWith("room:") ? renderRoom() : view === "create" ? renderCreate() : renderList();
    Object.entries(keep).forEach(([n, v]) => {
      const i = box.querySelector(`[name="${n}"]`);
      if (i) { if (i.type === "checkbox") i.checked = v; else i.value = v; }
    });
    if (focus && view === lastView) {
      const i = box.querySelector(`[name="${focus.name}"]`);
      if (i) { i.focus(); try { i.setSelectionRange(focus.a, focus.b); } catch (e) { /* 숫자 칸 등 */ } }
    }
    lastView = view;
  }

  // 1초마다 시간 숫자만 바꿔요 (전체를 다시 그리면 입력하던 한마디가 지워지니까)
  setInterval(() => {
    if (!S.roomId || !S.room) return;
    const people = S.room.people || {};
    box.querySelectorAll(".seat[data-uid]").forEach((li) => {
      const p = people[li.dataset.uid];
      if (p) li.querySelector("[data-time]").textContent = hms(live(p).time);
    });
    const tot = box.querySelector('[data-live="total"]');
    if (tot) tot.textContent = hm(roomStats(S.room).total);
  }, 1000);
  // 목록 화면은 30초마다 새로 그려서 '접속 중' 숫자를 맞춰요
  setInterval(() => { if (!S.roomId && S.view === "list") render(); }, 30000);

  // ---------------- 버튼 ----------------
  box.addEventListener("click", async (e) => {
    const join = e.target.closest("[data-join]");
    if (join) return enter(join.dataset.join);
    const a = e.target.closest("[data-act]");
    if (!a) return;
    const act = a.dataset.act;
    if (act === "login") return signIn();
    if (act === "logout") { await leave(false); await signOut(auth); return; }
    if (act === "nick") {
      const n = (prompt("새 닉네임 (최대 10자, 커뮤니티와 같이 써요)", S.nick) || "").trim().slice(0, 10);
      if (!n || n === S.nick) return;
      try { await setDoc(doc(db, "users", S.user.uid), { nick: n }, { merge: true }); S.nick = n; push(); render(); }
      catch (err) { console.error(err); toast("닉네임을 바꾸지 못했어요"); }
      return;
    }
    if (act === "create") {
      if (!S.user) { toast("방을 만들려면 먼저 로그인해 주세요"); return signIn(); }
      S.view = "create"; render(); box.querySelector("input[name=name]").focus(); return;
    }
    if (act === "back") { S.view = "list"; render(); return; }
    if (act === "leave") { if (confirm("방에서 나갈까요?")) { await leave(); toast("방에서 나왔어요"); } return; }
    if (act === "remove") return removeRoom();
    if (act === "sweep") return sweep();
    if (act === "copy") {
      const text = a.dataset.link;
      try { await navigator.clipboard.writeText(text); toast("🔗 초대 링크를 복사했어요"); }
      catch (err) { prompt("초대 링크를 복사하세요", text); }
    }
  });
  box.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.dataset.form === "code") enter(f.code.value);
    if (f.dataset.form === "create") create(f);
    if (f.dataset.form === "msg") {
      myMsg = f.msg.value.trim().slice(0, 40);
      await push();
      toast(myMsg ? "💬 한마디를 남겼어요" : "한마디를 지웠어요");
    }
  });

  // 초대 링크(study.html#room=ABC123)로 들어온 경우
  window.addEventListener("hashchange", () => {
    const h = location.hash.match(/room=([A-Za-z0-9]{6})/);
    if (h) enter(h[1]);
  });
  // 로그인 안 한 상태로 링크를 열었으면 안내
  if (pendingCode) {
    setTimeout(() => {
      if (!S.user && pendingCode) toast(`초대받은 방(${pendingCode})에 들어가려면 로그인해 주세요`);
    }, 2500);
  }

  render();
}
