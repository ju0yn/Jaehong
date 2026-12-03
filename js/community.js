// ---------- 커뮤니티 화면 ----------
// 주소(#)로 화면을 바꿔요:  #b/free = 자유게시판, #p/<글id> = 글 보기, #write/free = 글쓰기,
// #hot = HOT 게시판, #my/posts·comments·scrap = 내 활동, #search/<검색어> = 검색, #admin = 신고 목록(관리자)
//
// 글은 '저장소(store)'에 저장해요.
//  - Firebase 설정(js/firebase-config.js)이 비어 있으면: 이 브라우저에만 저장 (community-local.js)
//  - 설정이 있으면: Firebase에 저장해서 모두에게 보여요 (community-cloud.js)

const $ = (id) => document.getElementById(id);
let store = null;
let S = null;   // store.state (화면이 읽는 데이터)

// 공감이 이만큼 넘으면 HOT 게시물
// 관리자는 공감 수와 상관없이 글을 HOT으로 올리거나(hot: true) HOT에서 내릴 수 있어요(hot: false)
const HOT_LIKES = 10;

// ---------- 작은 도우미 ----------
let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}
const isCloud = () => S.mode === "cloud";
const postOf = (id) => S.posts.find((p) => p.id === id);
const visible = () => S.posts.filter((p) => !p.deleted);
const isHot = (p) => (p.hot === true || p.hot === false ? p.hot : p.likes >= HOT_LIKES);
const isPicked = (p) => p.hot === true;   // 관리자가 올린 글
// HOT 목록 순서: 관리자가 올린 글(최근에 올린 순) → 공감으로 올라온 글(최신순)
const hotOrder = (a, b) => (isPicked(b) - isPicked(a)) || (isPicked(a) ? (b.hotAt || 0) - (a.hotAt || 0) : b.at - a.at);
const newest = (a, b) => b.at - a.at;
const writerName = (p) => (p.anon ? "익명" : esc(p.nick || "닉네임 없음"));

// 로그인이 필요한 일(글쓰기·댓글·공감)을 하기 전에 확인
function needLogin() {
  if (S.user) return false;
  toast("로그인하면 쓸 수 있어요");
  store.signIn().catch(() => toast("로그인하지 못했어요"));
  return true;
}
// 닉네임으로 쓸 때 쓸 이름. 없으면 한 번 물어봐요
async function ensureNick() {
  if (S.nick) return S.nick;
  const n = (prompt("커뮤니티에서 쓸 닉네임을 정해 주세요 (최대 10자)") || "").trim().slice(0, 10);
  if (n) await store.setNick(n);
  return n;
}
// 저장소 작업이 실패하면 이유를 알려 줘요 (서버 규칙에 막힌 경우 등)
async function run(task, okMsg) {
  try {
    const r = await task();
    if (okMsg) toast(okMsg);
    return r;
  } catch (e) {
    console.error(e);
    const code = String((e && e.code) || e);
    toast(code.includes("permission") ? "⚠️ 저장할 권한이 없어요. 로그인 상태를 확인해 주세요" : "⚠️ 저장하지 못했어요. 인터넷 연결을 확인해 주세요");
    throw e;
  }
}

// ---------- 왼쪽 게시판 목록 ----------
function renderBoards(current) {
  const count = (id) => visible().filter((p) => p.board === id).length;
  $("cmBoards").innerHTML = `
    <div class="cm-board-group">
      <h4>게시판</h4>
      <ul>${BOARDS.map((b) => `
        <li><a href="#b/${b.id}" class="${current === b.id ? "on" : ""}">${b.icon} ${b.name}<small>${count(b.id)}</small></a></li>`).join("")}
      </ul>
    </div>
    <hr>
    <div class="cm-board-group">
      <h4>모아 보기</h4>
      <ul>
        <li><a href="#hot" class="${current === "hot" ? "on" : ""}">🔥 HOT 게시판<small>${visible().filter(isHot).length}</small></a></li>
        <li><a href="#my/posts" class="${current === "my-posts" ? "on" : ""}">✍️ 내가 쓴 글<small>${myPosts().length}</small></a></li>
        <li><a href="#my/comments" class="${current === "my-comments" ? "on" : ""}">💬 댓글 단 글<small>${myCommented().length}</small></a></li>
        <li><a href="#my/scrap" class="${current === "my-scrap" ? "on" : ""}">⭐ 내 스크랩<small>${myScraps().length}</small></a></li>
        ${S.admin ? `<li><a href="#admin" class="${current === "admin" ? "on" : ""}">🛡️ 신고·오류 목록</a></li>` : ""}
      </ul>
    </div>`;
}

// ---------- 글 목록 ----------
function postItem(p, showBoard) {
  const b = boardOf(p.board);
  return `
    <li><a href="#p/${p.id}">
      <div class="t">${esc(p.title)}</div>
      <div class="p">${esc(p.body)}</div>
      <div class="cm-meta">
        ${showBoard ? `<span class="board-tag">${b.name}</span>` : ""}
        <span>${timeAgo(p.at)}</span>
        <span>${writerName(p)}</span>
        <span class="like">♥ ${p.likes}</span>
        <span class="cmt">💬 ${p.commentCount}</span>
        ${isHot(p) ? `<span class="hot">${isPicked(p) ? "📌 HOT" : "HOT"}</span>` : ""}
        ${p.sample ? `<span>· 예시 글</span>` : ""}
      </div>
    </a></li>`;
}
const listHtml = (list, empty) => list.length ? list.map((p) => postItem(p, view.kind !== "b")).join("")
  : `<li class="cm-empty">${S.ready ? empty : "불러오는 중…"}</li>`;

// 검색창 (모든 게시판의 제목·내용)
function searchBar(q) {
  return `<form class="cm-search" id="cmSearch">
    <input name="q" value="${esc(q)}" placeholder="🔍 전체 게시판에서 검색" aria-label="글 검색" maxlength="30">
    <button class="chip" type="submit">검색</button></form>`;
}
function bindSearch() {
  const f = $("cmSearch");
  if (f) f.onsubmit = (e) => {
    e.preventDefault();
    const q = f.q.value.trim();
    if (q) location.hash = "#search/" + encodeURIComponent(q);
  };
}

// 지금 화면에 보여 줄 목록 (게시판·HOT·내 활동·검색)
const myPosts = () => visible().filter((p) => p.mine || S.myPosts.has(p.id));
const myCommented = () => visible().filter((p) => S.myCommented.has(p.id));
const myScraps = () => visible().filter((p) => S.scrapped.has(p.id));
function listFor(v) {
  if (v.kind === "b") return visible().filter((p) => p.board === v.board.id).sort(newest);
  if (v.kind === "hot") return visible().filter(isHot).sort(hotOrder);
  if (v.kind === "my") return (v.arg === "comments" ? myCommented() : v.arg === "scrap" ? myScraps() : myPosts()).sort(newest);
  if (v.kind === "search") {
    const words = v.q.toLowerCase().split(/\s+/).filter(Boolean);
    return visible().filter((p) => words.every((w) => (p.title + " " + p.body).toLowerCase().includes(w))).sort(newest);
  }
  return [];
}
const MY = {
  posts: ["✍️ 내가 쓴 글", "익명으로 쓴 글도 나에게만 보여요", "아직 쓴 글이 없어요."],
  comments: ["💬 댓글 단 글", "내가 댓글이나 답글을 단 글", "아직 댓글을 단 글이 없어요."],
  scrap: ["⭐ 내 스크랩", "나중에 다시 보려고 모아 둔 글", "글 아래 ⭐ 스크랩을 누르면 여기 모여요."],
};

function renderList() {
  const v = view;
  let head, empty, key;
  if (v.kind === "b") {
    head = `<div><h2>${v.board.icon} ${v.board.name}</h2><p>${v.board.desc}</p></div>
      <a href="#write/${v.board.id}" class="btn">✏️ 글쓰기</a>`;
    empty = "아직 글이 없어요. 첫 글을 남겨 보세요!"; key = v.board.id;
  } else if (v.kind === "hot") {
    head = `<div><h2>🔥 HOT 게시판</h2><p>공감 ${HOT_LIKES}개 이상 받은 글과 관리자가 고른 글(📌)이 모여요</p></div>`;
    empty = "아직 HOT 게시물이 없어요."; key = "hot";
  } else if (v.kind === "my") {
    const [t, d, e] = MY[v.arg] || MY.posts;
    head = `<div><h2>${t}</h2><p>${d}</p></div>`; empty = e; key = "my-" + (MY[v.arg] ? v.arg : "posts");
  } else {
    head = `<div><h2>🔍 '${esc(v.q)}' 검색 결과</h2><p id="cmFound"></p></div>`;
    empty = "검색 결과가 없어요. 다른 단어로 찾아보세요."; key = "search";
  }
  const list = listFor(v);
  $("cmMain").innerHTML = `
    <div class="cm-head">${head}</div>
    ${v.kind === "b" || v.kind === "search" ? searchBar(v.q || "") : ""}
    <ul class="cm-list" id="cmList">${listHtml(list, empty)}</ul>`;
  if ($("cmFound")) $("cmFound").textContent = `${list.length}개의 글을 찾았어요`;
  bindSearch();
  view.empty = empty;
  view.key = key;
  renderBoards(key);
}

// ---------- 글 보기 ----------
let replyTo = null;   // 답글을 다는 중인 댓글 id

// 댓글 단 사람마다 익명1, 익명2 … 번호를 붙여요 (글쓴이는 "익명(글쓴이)")
function commenterNames(p, comments) {
  const names = {};
  let n = 0;
  comments.forEach((c) => {
    if (c.who === p.who) names[c.who] = p.anon && c.anon ? "익명(글쓴이)" : `${esc(c.nick || p.nick || "글쓴이")}(글쓴이)`;
    else if (!(c.who in names)) names[c.who] = c.anon ? `익명${++n}` : esc(c.nick || "닉네임 없음");
  });
  return names;
}
function commentsHtml(p) {
  const comments = S.comments[p.id];
  if (!comments) return `<li class="cm-empty">댓글을 불러오는 중…</li>`;
  const names = commenterNames(p, comments);
  const item = (c, reply) => `
    <li class="${reply ? "reply" : ""}" data-cid="${c.id}">
      <div class="who ${c.who === p.who ? "writer" : ""}">${c.deleted ? "(삭제됨)" : names[c.who]}</div>
      <div class="txt">${c.deleted ? `<span style="color:var(--muted)">삭제된 댓글이에요.</span>` : esc(c.body)}</div>
      <div class="row"><span>${timeAgo(c.at)}</span>
        ${!reply && !c.deleted && !p.deleted ? `<button data-act="reply">답글</button>` : ""}
        ${c.mine && !c.deleted ? `<button data-act="del">삭제</button>` : ""}
        ${!c.mine && !c.deleted && isCloud() ? `<button data-act="report">신고</button>` : ""}
        ${S.admin && !c.mine && !c.deleted ? `<button data-act="admindel">관리자 삭제</button>` : ""}
      </div>
    </li>`;
  return comments.filter((c) => !c.parent)
    .map((c) => item(c, false) + comments.filter((r) => r.parent === c.id).map((r) => item(r, true)).join("")).join("");
}
function articleHtml(p) {
  if (p.deleted) return `<div class="cm-empty">삭제된 글이에요.</div>`;
  return `
      <div class="cm-author">
        <div class="cm-avatar">${p.anon ? "🦁" : "🙂"}</div>
        <div><b>${writerName(p)}</b><small>${timeAgo(p.at)}${p.sample ? " · 예시 글" : ""}</small></div>
      </div>
      <h1>${esc(p.title)}</h1>
      <div class="cm-body">${esc(p.body)}</div>
      <div class="cm-actions">
        <button class="like ${S.liked.has(p.id) ? "on" : ""}" data-act="like" aria-pressed="${S.liked.has(p.id)}">♥ 공감 ${p.likes}</button>
        <button class="scrap ${S.scrapped.has(p.id) ? "on" : ""}" data-act="scrap" aria-pressed="${S.scrapped.has(p.id)}">⭐ 스크랩</button>
        <span class="cm-meta" style="margin:0 0 0 4px"><span class="cmt">💬 ${p.commentCount}</span></span>
        ${!p.mine && isCloud() ? `<button data-act="report">🚨 신고</button>` : ""}
        ${p.mine ? `<button class="del" data-act="del">🗑 삭제</button>` : ""}
        ${S.admin && !p.mine ? `<button class="del" data-act="admindel">🛡️ 관리자 삭제</button>` : ""}
        ${S.admin && isCloud() ? (isHot(p)
          ? `<button class="cm-hotbtn" data-act="unhot">🛡️ HOT에서 내리기</button>`
          : `<button class="cm-hotbtn" data-act="hot">🛡️ HOT으로 올리기</button>`) : ""}
      </div>`;
}
function commentFormHtml(b) {
  if (isCloud() && !S.user) {
    return `<div class="cm-cform"><span style="flex:1;font-size:.9rem;color:var(--muted)">로그인하면 댓글을 쓸 수 있어요</span>
      <button class="btn" type="button" data-act="login">구글로 로그인</button></div>`;
  }
  return `
    <div class="cm-replying" id="cmReplying" hidden><span>↳ 답글 쓰는 중</span><button type="button" id="cmReplyCancel">취소</button></div>
    <form class="cm-cform" id="cmCForm">
      <input type="text" id="cmCText" maxlength="500" placeholder="댓글을 입력하세요" aria-label="댓글">
      <label><input type="checkbox" id="cmCAnon" checked${b.forceAnon ? " disabled" : ""}> 익명</label>
      <button class="btn" type="submit">등록</button>
    </form>`;
}

function renderPost() {
  const p = postOf(view.id);
  if (!p) {
    $("cmMain").innerHTML = `<a href="#b/free" class="cm-back">← 자유게시판</a><div class="cm-empty">${S.ready ? "없는 글이에요." : "불러오는 중…"}</div>`;
    renderBoards("");
    return;
  }
  const b = boardOf(p.board);
  store.watchComments(p.id);
  $("cmMain").innerHTML = `
    <a href="#b/${b.id}" class="cm-back">← ${b.name}</a>
    <article class="cm-post" id="cmArticle">${articleHtml(p)}</article>
    <ul class="cm-comments" id="cmComments">${commentsHtml(p)}</ul>
    <div id="cmCFormWrap">${p.deleted ? "" : commentFormHtml(b)}</div>`;
  replyTo = null;
  bindCommentForm(p);
  renderBoards(b.id);
}

function bindCommentForm(p) {
  const form = $("cmCForm");
  if (!form) return;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const body = $("cmCText").value.trim();
    if (!body || needLogin()) return;
    const anon = $("cmCAnon").checked;
    if (!anon && !(await ensureNick())) return;
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      await run(() => store.addComment(p.id, { body, anon, parent: replyTo }), "💬 댓글을 달았어요");
      $("cmCText").value = "";
      cancelReply();
      const list = document.querySelectorAll("#cmComments li");
      if (list.length) list[list.length - 1].scrollIntoView({ block: "nearest" });
    } catch (err) { /* run()이 안내해요 */ } finally { btn.disabled = false; }
  };
  $("cmReplyCancel").onclick = cancelReply;
}
function cancelReply() {
  replyTo = null;
  if (!$("cmReplying")) return;
  $("cmReplying").hidden = true;
  $("cmCText").placeholder = "댓글을 입력하세요";
}

// 글 보기 화면의 버튼들 (공감·스크랩·삭제·신고·답글)
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("#cmMain button[data-act]");
  if (!btn || view.kind !== "p") return;
  const p = postOf(view.id);
  if (!p) return;
  const act = btn.dataset.act;
  const li = btn.closest("li[data-cid]");
  const cid = li && li.dataset.cid;

  if (act === "login") { store.signIn().catch(() => toast("로그인하지 못했어요")); return; }
  if (act === "reply") {
    if (needLogin()) return;
    replyTo = cid;
    $("cmReplying").hidden = false;
    $("cmCText").placeholder = "답글을 입력하세요";
    $("cmCText").focus();
    return;
  }
  if (act === "like") {
    if (needLogin()) return;
    btn.disabled = true;
    const on = await run(() => store.toggleLike(p.id)).catch(() => null);
    if (on) toast("♥ 공감했어요");
    btn.disabled = false;
    return;
  }
  if (act === "scrap") {
    if (needLogin()) return;
    const on = await run(() => store.toggleScrap(p.id)).catch(() => null);
    if (on !== null) toast(on ? "⭐ 스크랩했어요" : "스크랩을 취소했어요");
    return;
  }
  if (act === "report") {
    if (needLogin()) return;
    const reason = (prompt("신고 이유를 적어 주세요 (예: 욕설·비방, 개인정보, 광고·도배)") || "").trim().slice(0, 200);
    if (!reason) return;
    await run(() => store.report(p.id, cid || null, reason), "🚨 신고했어요. 관리자가 확인할게요").catch(() => {});
    return;
  }
  if (act === "hot" || act === "unhot") {
    if (!S.admin) return;
    const up = act === "hot";
    if (!up && !confirm(p.likes >= HOT_LIKES
      ? `공감 ${p.likes}개라 자동으로 HOT에 오른 글이에요. 그래도 HOT에서 내릴까요?`
      : "이 글을 HOT 게시판에서 내릴까요?")) return;
    btn.disabled = true;
    await run(() => store.setHot(p.id, up), up ? "📌 HOT 게시판에 올렸어요" : "HOT 게시판에서 내렸어요").catch(() => {});
    btn.disabled = false;
    return;
  }
  if (act === "del" || act === "admindel") {
    if (cid) {
      if (!confirm("댓글을 삭제할까요?")) return;
      await run(() => store.deleteComment(p.id, cid), "댓글을 삭제했어요").catch(() => {});
    } else {
      if (!confirm("이 글을 삭제할까요? 댓글도 함께 보이지 않게 돼요.")) return;
      await run(() => store.deletePost(p.id), "🗑 글을 삭제했어요").catch(() => {});
      location.hash = `#b/${p.board}`;
    }
  }
});

// ---------- 글쓰기 ----------
function renderWrite() {
  const b = view.board;
  if (isCloud() && !S.user) {
    $("cmMain").innerHTML = `<a href="#b/${b.id}" class="cm-back">← ${b.name}</a>
      <div class="cm-empty">✏️ 글을 쓰려면 로그인이 필요해요.<br><br><button class="btn" id="cmLoginW">구글로 로그인</button></div>`;
    $("cmLoginW").onclick = () => store.signIn().catch(() => toast("로그인하지 못했어요"));
    renderBoards(b.id);
    return;
  }
  $("cmMain").innerHTML = `
    <a href="#b/${b.id}" class="cm-back">← ${b.name}</a>
    <form class="cm-write" id="cmWrite">
      <label class="f" for="wBoard">게시판</label>
      <select id="wBoard">${BOARDS.map((x) => `<option value="${x.id}"${x.id === b.id ? " selected" : ""}>${x.icon} ${x.name}</option>`).join("")}</select>
      <label class="f" for="wTitle">제목</label>
      <input id="wTitle" maxlength="60" placeholder="제목을 입력하세요" required>
      <label class="f" for="wBody">내용</label>
      <textarea id="wBody" maxlength="2000" placeholder="에리카 광장은 누구나 기분 좋게 쓸 수 있는 곳이 되도록 지켜 주세요." required></textarea>
      <div class="cm-count" id="wCount">0 / 2000</div>
      <div class="bottom">
        <label><input type="checkbox" id="wAnon" checked> 익명으로 쓰기</label>
        <button class="btn" type="submit">등록</button>
      </div>
      <p class="rules">· 다른 사람을 비방하거나 개인정보(실명·연락처·학번)를 올리지 말아 주세요.<br>· 장터 글은 거래 장소를 사람 많은 곳으로 정해 주세요.${isCloud() ? "<br>· 글은 모든 방문자에게 공개돼요. 규칙에 어긋난 글은 관리자가 지울 수 있어요." : ""}</p>
    </form>`;
  const syncAnon = () => {
    const force = boardOf($("wBoard").value).forceAnon;
    $("wAnon").disabled = !!force;
    if (force) $("wAnon").checked = true;
  };
  $("wBoard").addEventListener("change", syncAnon);
  syncAnon();
  $("wBody").addEventListener("input", () => ($("wCount").textContent = `${$("wBody").value.length} / 2000`));
  $("cmWrite").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = $("wTitle").value.trim(), body = $("wBody").value.trim();
    if (!title || !body) { toast("제목과 내용을 모두 써 주세요"); return; }
    if (needLogin()) return;
    const anon = $("wAnon").checked;
    if (!anon && !(await ensureNick())) return;
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const id = await run(() => store.addPost({ board: $("wBoard").value, title, body, anon }), "✅ 글을 올렸어요");
      location.hash = `#p/${id}`;
    } catch (err) { btn.disabled = false; }
  });
  renderBoards(b.id);
  $("wTitle").focus();
}

// ---------- 신고 목록 (관리자) ----------
async function renderAdmin() {
  renderBoards("admin");
  if (!S.admin) { $("cmMain").innerHTML = `<div class="cm-empty">관리자만 볼 수 있어요.</div>`; return; }
  $("cmMain").innerHTML = `<div class="cm-head"><div><h2>🛡️ 신고 목록</h2><p>확인한 신고는 '처리 완료'로 지워 주세요</p></div></div>
    <ul class="cm-list" id="cmList"><li class="cm-empty">불러오는 중…</li></ul>`;
  let reports = [];
  try { reports = await store.loadReports(); } catch (e) { $("cmList").innerHTML = `<li class="cm-empty">신고 목록을 불러오지 못했어요.</li>`; return; }
  $("cmList").innerHTML = reports.length ? reports.map((r) => {
    const p = postOf(r.postId);
    return `<li style="padding:14px 18px"><div class="t">${p ? esc(p.title) : "(목록에 없는 글)"} ${r.commentId ? "<small>· 댓글 신고</small>" : ""}</div>
      <div class="p">사유: ${esc(r.reason)}</div>
      <div class="cm-meta"><span>${timeAgo(r.at)}</span><a href="#p/${r.postId}" style="color:var(--blue)">글 보러 가기</a>
        <button class="chip" data-rid="${r.id}">처리 완료</button></div></li>`;
  }).join("") : `<li class="cm-empty">새 신고가 없어요 🎉</li>`;
  $("cmList").onclick = async (e) => {
    const b = e.target.closest("button[data-rid]");
    if (!b) return;
    await run(() => store.resolveReport(b.dataset.rid), "처리했어요").catch(() => {});
    renderAdmin();
  };
  // 사이트 오류 신고 (미니게임 등에서 보낸 것)
  if (!store.loadBugs) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `<div class="cm-head" style="margin-top:10px"><div><h2>🐞 오류 신고</h2><p>미니게임 등에서 방문자가 보낸 오류·건의예요. 고친 뒤 '해결'로 지워 주세요</p></div></div>
    <ul class="cm-list" id="cmBugs"><li class="cm-empty">불러오는 중…</li></ul>`;
  $("cmMain").append(...wrap.children);
  const KIND = { stuck: "멈춤", text: "문장·오타", number: "숫자", button: "버튼", design: "화면", idea: "건의", etc: "기타" };
  let bugs = [];
  try { bugs = await store.loadBugs(); } catch (e) { $("cmBugs").innerHTML = `<li class="cm-empty">오류 신고를 불러오지 못했어요. (firestore.rules를 다시 게시했는지 확인해 주세요)</li>`; return; }
  $("cmBugs").innerHTML = bugs.length ? bugs.map((r) => `
    <li style="padding:14px 18px"><div class="t">[${KIND[r.kind] || r.kind}] ${esc(r.text)}</div>
      ${r.context ? `<details><summary style="cursor:pointer;color:var(--muted);font-size:.85rem">상태·오류 기록 보기</summary><pre style="white-space:pre-wrap;font-size:.78rem;background:#f8fafc;padding:8px;border-radius:8px">${esc(r.context)}</pre></details>` : ""}
      <div class="cm-meta"><span>${timeAgo(r.at)}</span><span>${esc(r.page)}</span><span title="${esc(r.ua)}">${/Mobile|Android|iPhone/.test(r.ua) ? "📱 모바일" : "💻 PC"}</span>
        <button class="chip" data-bid="${r.id}">해결</button></div></li>`).join("") : `<li class="cm-empty">새 오류 신고가 없어요 🎉</li>`;
  $("cmBugs").onclick = async (e) => {
    const b = e.target.closest("button[data-bid]");
    if (!b) return;
    await run(() => store.resolveBug(b.dataset.bid), "해결로 표시했어요").catch(() => {});
    renderAdmin();
  };
}

// ---------- 오른쪽: 내 정보(로그인), HOT, 최신 글 ----------
function renderSide() {
  const mini = (p) => `<li><a href="#p/${p.id}"><span class="t">${esc(p.title)}</span>
    <small>${boardOf(p.board).name} · <span class="like">♥ ${p.likes}</span> · 💬 ${p.commentCount}</small></a></li>`;
  const hot = visible().filter(isHot).sort((a, b) => (isPicked(b) - isPicked(a)) || b.likes - a.likes).slice(0, 4);
  const recent = visible().sort(newest).slice(0, 5);
  let me;
  if (isCloud() && !S.user) {
    me = `<div class="cm-me"><div class="cm-avatar">🦁</div><div><b>로그인이 필요해요</b><small>글을 읽는 건 로그인 없이도 돼요</small></div></div>
      <button class="btn" id="cmLogin" style="margin-top:12px;width:100%">구글로 로그인</button>`;
  } else {
    me = `<div class="cm-me"><div class="cm-avatar">🦁</div>
        <div><b>${S.nick ? esc(S.nick) : "닉네임 없음"}</b><small>${S.admin ? "🛡️ 관리자 · " : ""}익명 글은 닉네임이 보이지 않아요</small></div></div>
      <button class="chip" id="cmNick" style="margin-top:10px;width:100%">${S.nick ? "닉네임 바꾸기" : "닉네임 정하기"}</button>
      ${isCloud() ? `<button class="chip" id="cmLogout" style="margin-top:6px;width:100%">로그아웃</button>` : ""}
      <div class="cm-me-links"><a href="#my/posts">✍️ 내 글</a><a href="#my/comments">💬 댓글</a><a href="#my/scrap">⭐ 스크랩</a></div>`;
  }
  $("cmSide").innerHTML = `
    <div class="card">${me}</div>
    <div class="card"><h4>🔥 HOT 게시물 <a href="#hot">더 보기</a></h4>
      <ul class="cm-mini">${hot.length ? hot.map(mini).join("") : `<li><small>아직 없어요</small></li>`}</ul></div>
    <div class="card"><h4>🕒 최신 글</h4><ul class="cm-mini">${recent.length ? recent.map(mini).join("") : `<li><small>아직 글이 없어요</small></li>`}</ul></div>`;
  if ($("cmLogin")) $("cmLogin").onclick = () => store.signIn().catch(() => toast("로그인하지 못했어요"));
  if ($("cmLogout")) $("cmLogout").onclick = () => store.signOut().then(() => toast("로그아웃했어요"));
  if ($("cmNick")) $("cmNick").onclick = async () => {
    const n = (prompt("닉네임 (최대 10자)", S.nick) || "").trim().slice(0, 10);
    if (!n) return;
    await run(() => store.setNick(n), "닉네임을 바꿨어요").catch(() => {});
  };
}

// ---------- 주소에 따라 화면 고르기 ----------
let view = { kind: "b" };
function parseHash() {
  const [kind, arg] = location.hash.slice(1).split("/");
  const board = (id) => boardOf(id) || BOARDS[0];
  if (kind === "p") return { kind: "p", id: arg };
  if (kind === "write") return { kind: "write", board: board(arg) };
  if (kind === "hot") return { kind: "hot" };
  if (kind === "my") return { kind: "my", arg };
  if (kind === "search") {
    let q = arg || "";
    try { q = decodeURIComponent(q); } catch (e) { /* 잘못된 %가 섞인 주소는 그대로 검색 */ }
    return { kind: "search", q };
  }
  if (kind === "admin") return { kind: "admin" };
  return { kind: "b", board: board(arg || "free") };
}
function route() {
  view = parseHash();
  if (view.kind === "p") renderPost();
  else if (view.kind === "write") renderWrite();
  else if (view.kind === "admin") renderAdmin();
  else renderList();
  renderSide();
  window.scrollTo({ top: 0 });
}

// 데이터가 바뀌면(새 글, 다른 사람의 댓글 등) 입력 중인 내용은 그대로 두고 필요한 부분만 다시 그려요
function refresh() {
  if (view.kind === "p") {
    const p = postOf(view.id);
    if (!p || !$("cmArticle")) { renderPost(); }
    else {
      $("cmArticle").innerHTML = articleHtml(p);
      $("cmComments").innerHTML = commentsHtml(p);
      // 로그인 상태가 바뀌어 댓글 칸 모양이 달라져야 하면 다시 그려요
      const needForm = !p.deleted && !(isCloud() && !S.user);
      if (needForm !== !!$("cmCForm")) { $("cmCFormWrap").innerHTML = p.deleted ? "" : commentFormHtml(boardOf(p.board)); bindCommentForm(p); }
      renderBoards(boardOf(p.board).id);
    }
  } else if (view.kind === "write") {
    if (isCloud() && (!S.user) !== !$("cmWrite")) renderWrite();   // 로그인하면 글쓰기 칸을 보여 줘요
    else renderBoards(view.board.id);
  } else if (view.kind === "admin") {
    renderBoards("admin");
  } else if ($("cmList")) {
    $("cmList").innerHTML = listHtml(listFor(view), view.empty);
    if ($("cmFound")) $("cmFound").textContent = `${listFor(view).length}개의 글을 찾았어요`;
    renderBoards(view.key);
  }
  renderSide();
}

// ---------- 시작 ----------
function start(s) {
  store = s;
  S = store.state;
  document.querySelector(".cm-notice").innerHTML = isCloud()
    ? "📢 <b>모든 방문자에게 공개되는 게시판이에요.</b> 글을 읽는 건 누구나, 쓰는 건 구글 로그인 후에 할 수 있어요. 익명 글은 누가 썼는지 다른 사람이 알 수 없어요. 비방·개인정보·광고 글은 신고해 주세요."
    : "🛠️ <b>체험 모드예요.</b> 서버 설정이 없어서 글·댓글·공감이 <b>이 브라우저에만 저장</b>되고, 다른 사람에게는 보이지 않아요. 미리 들어 있는 글은 화면 구성을 보여 주기 위한 <b>예시 글</b>이에요.";
  store.onChange(refresh);
  window.addEventListener("hashchange", route);
  route();
}
// 서버에 못 붙었을 때: 빈 게시판 목록 칸은 숨기고, 안내는 한 번만 + 다시 시도 버튼
window.cmShowOffline = () => {
  if (store) return;
  document.querySelector(".cm-layout").classList.add("offline");
  $("cmBoards").hidden = true;
  $("cmSide").hidden = true;
  document.querySelector(".cm-notice").hidden = true;
  $("cmMain").innerHTML = `<div class="cm-empty">⚠️ 지금은 에리카 광장 서버에 연결할 수 없어요.<br><small>인터넷 연결을 확인해 주세요. 학교·회사 와이파이에서 막혀 있을 수도 있어요.</small><br><button type="button" class="btn light" onclick="location.reload()" style="margin-top:14px">🔄 다시 시도</button></div>`;
};
if (window.FIREBASE_CONFIG) {
  // Firebase 저장소는 community-cloud.js(모듈)가 준비되면 알려 줘요
  $("cmMain").innerHTML = `<div class="cm-empty">커뮤니티를 불러오는 중…</div>`;
  window.addEventListener("cm-cloud-ready", (e) => start(e.detail), { once: true });
  setTimeout(() => { if (!store) window.cmShowOffline(); }, 10000);
} else {
  start(createLocalStore());
}
