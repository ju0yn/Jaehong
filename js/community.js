// ---------- 커뮤니티 화면 ----------
// 주소(#)로 화면을 바꿔요:  #b/free = 자유게시판, #p/<글id> = 글 보기

let db = loadCommunity();
saveCommunity(db);   // 첫 방문이면 예시 글을 저장해 둬요

const $ = (id) => document.getElementById(id);

// 화면 아래 잠깐 뜨는 안내
let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
}

// 실명(닉네임)으로 쓸 때 쓸 이름. 없으면 한 번 물어봐요
function ensureNick() {
  if (db.nick) return db.nick;
  const n = (prompt("커뮤니티에서 쓸 닉네임을 정해 주세요 (최대 10자)") || "").trim().slice(0, 10);
  if (n) { db.nick = n; saveCommunity(db); }
  return n;
}

// 글 하나 찾기
const postOf = (id) => db.posts.find((p) => p.id === id);
const likesOf = (p) => p.likes + (db.liked.includes(p.id) ? 1 : 0);

// 글쓴이 이름: 익명이면 "익명", 아니면 닉네임
function writerName(p) {
  return p.anon ? "익명" : esc(p.nick || "닉네임 없음");
}

// 공감이 이만큼 넘으면 HOT 게시물
const HOT_LIKES = 10;
const isHot = (p) => likesOf(p) >= HOT_LIKES;

// ---------- 왼쪽 게시판 목록 ----------
function renderBoards(current) {
  const count = (id) => db.posts.filter((p) => p.board === id).length;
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
        <li><a href="#hot" class="${current === "hot" ? "on" : ""}">🔥 HOT 게시판<small>${db.posts.filter(isHot).length}</small></a></li>
        <li><a href="#my/posts" class="${current === "my-posts" ? "on" : ""}">✍️ 내가 쓴 글<small>${myPosts().length}</small></a></li>
        <li><a href="#my/comments" class="${current === "my-comments" ? "on" : ""}">💬 댓글 단 글<small>${myCommented().length}</small></a></li>
        <li><a href="#my/scrap" class="${current === "my-scrap" ? "on" : ""}">⭐ 내 스크랩<small>${db.scrapped.length}</small></a></li>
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
        <span class="like">♥ ${likesOf(p)}</span>
        <span class="cmt">💬 ${p.comments.length}</span>
        ${isHot(p) ? `<span class="hot">HOT</span>` : ""}
        ${p.sample ? `<span>· 예시 글</span>` : ""}
      </div>
    </a></li>`;
}

function renderBoard(boardId) {
  const b = boardOf(boardId) || BOARDS[0];
  const list = db.posts.filter((p) => p.board === b.id).sort((x, y) => y.at - x.at);
  $("cmMain").innerHTML = `
    <div class="cm-head">
      <div><h2>${b.icon} ${b.name}</h2><p>${b.desc}</p></div>
      <a href="#write/${b.id}" class="btn">✏️ 글쓰기</a>
    </div>
    ${searchBar("")}
    <ul class="cm-list">${list.length ? list.map((p) => postItem(p, false)).join("") :
      `<li class="cm-empty">아직 글이 없어요. 첫 글을 남겨 보세요!</li>`}</ul>`;
  renderBoards(b.id);
}

// 여러 게시판 글을 한 목록으로 (HOT, 검색, 내 활동에서 같이 써요)
function renderMixed(key, title, desc, list, empty) {
  $("cmMain").innerHTML = `
    <div class="cm-head"><div><h2>${title}</h2><p>${desc}</p></div></div>
    <ul class="cm-list">${list.length ? list.map((p) => postItem(p, true)).join("") : `<li class="cm-empty">${empty}</li>`}</ul>`;
  renderBoards(key);
}
// 내 활동
const myPosts = () => db.posts.filter((p) => p.mine);
const myCommented = () => db.posts.filter((p) => p.comments.some((c) => c.mine && !c.deleted));
function renderMy(what) {
  const newest = (a, b) => b.at - a.at;
  if (what === "comments") renderMixed("my-comments", "💬 댓글 단 글", "내가 댓글이나 답글을 단 글", myCommented().sort(newest), "아직 댓글을 단 글이 없어요.");
  else if (what === "scrap") renderMixed("my-scrap", "⭐ 내 스크랩", "나중에 다시 보려고 모아 둔 글",
    db.scrapped.map(postOf).filter(Boolean).sort(newest), "글 아래 ⭐ 스크랩을 누르면 여기 모여요.");
  else renderMixed("my-posts", "✍️ 내가 쓴 글", "익명으로 쓴 글도 나에게만 보여요", myPosts().sort(newest), "아직 쓴 글이 없어요.");
}

function renderHot() {
  const list = db.posts.filter(isHot).sort((a, b) => b.at - a.at);
  renderMixed("hot", "🔥 HOT 게시판", `공감 ${HOT_LIKES}개 이상 받은 글이 모여요`, list, "아직 HOT 게시물이 없어요.");
}

// ---------- 검색 (제목·내용, 모든 게시판) ----------
function searchBar(q) {
  return `<form class="cm-search" onsubmit="event.preventDefault(); const q=this.q.value.trim(); if(q) location.hash='#search/'+encodeURIComponent(q);">
    <input name="q" value="${esc(q)}" placeholder="🔍 전체 게시판에서 검색" aria-label="글 검색" maxlength="30">
    <button class="chip" type="submit">검색</button></form>`;
}
function renderSearch(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (p) => words.every((w) => (p.title + " " + p.body).toLowerCase().includes(w));
  const list = db.posts.filter(hit).sort((a, b) => b.at - a.at);
  renderMixed("search", `🔍 '${esc(q)}' 검색 결과`, `${list.length}개의 글을 찾았어요`, list, "검색 결과가 없어요. 다른 단어로 찾아보세요.");
  $("cmMain").querySelector(".cm-head").insertAdjacentHTML("afterend", searchBar(q));
}

// ---------- 글 보기 ----------
let replyTo = null;   // 답글을 다는 중인 댓글 id
// 댓글 단 사람마다 익명1, 익명2 … 번호를 붙여요 (글쓴이는 "익명(글쓴이)")
function commenterNames(p) {
  const names = {};
  let n = 0;
  p.comments.forEach((c) => {
    if (c.who === p.who) names[c.who] = p.anon && c.anon ? "익명(글쓴이)" : `${esc(c.nick || p.nick || "글쓴이")}(글쓴이)`;
    else if (!(c.who in names)) names[c.who] = c.anon ? `익명${++n}` : esc(c.nick || "닉네임 없음");
  });
  return names;
}

function renderComments(p) {
  const names = commenterNames(p);
  const top = p.comments.filter((c) => !c.parent);
  const item = (c, reply) => `
    <li class="${reply ? "reply" : ""}" data-cid="${c.id}">
      <div class="who ${c.who === p.who ? "writer" : ""}">${c.deleted ? "(삭제됨)" : names[c.who]}</div>
      <div class="txt">${c.deleted ? `<span style="color:var(--muted)">삭제된 댓글이에요.</span>` : esc(c.body)}</div>
      <div class="row"><span>${timeAgo(c.at)}</span>
        ${!reply && !c.deleted ? `<button data-act="reply">답글</button>` : ""}
        ${c.mine && !c.deleted ? `<button data-act="del">삭제</button>` : ""}
      </div>
    </li>`;
  return top.map((c) => item(c, false) + p.comments.filter((r) => r.parent === c.id).map((r) => item(r, true)).join("")).join("");
}

function renderPost(id) {
  const p = postOf(id);
  if (!p) { location.hash = "#b/free"; return; }
  const b = boardOf(p.board);
  $("cmMain").innerHTML = `
    <a href="#b/${b.id}" class="cm-back">← ${b.name}</a>
    <article class="cm-post">
      <div class="cm-author">
        <div class="cm-avatar">${p.anon ? "🦁" : "🙂"}</div>
        <div><b>${writerName(p)}</b><small>${timeAgo(p.at)}${p.sample ? " · 예시 글" : ""}</small></div>
      </div>
      <h1>${esc(p.title)}</h1>
      <div class="cm-body">${esc(p.body)}</div>
      <div class="cm-actions">
        <button class="like ${db.liked.includes(p.id) ? "on" : ""}" id="cmLike" aria-pressed="${db.liked.includes(p.id)}">♥ 공감 ${likesOf(p)}</button>
        <button class="scrap ${db.scrapped.includes(p.id) ? "on" : ""}" id="cmScrap" aria-pressed="${db.scrapped.includes(p.id)}">⭐ 스크랩</button>
        <span class="cm-meta" style="margin:0 0 0 4px"><span class="cmt">💬 ${p.comments.length}</span></span>
        ${p.mine ? `<button class="del" id="cmDel">🗑 삭제</button>` : ""}
      </div>
    </article>
    <ul class="cm-comments">${renderComments(p)}</ul>
    <div class="cm-replying" id="cmReplying" hidden><span>↳ 답글 쓰는 중</span><button id="cmReplyCancel">취소</button></div>
    <form class="cm-cform" id="cmCForm">
      <input type="text" id="cmCText" maxlength="500" placeholder="댓글을 입력하세요" aria-label="댓글">
      <label><input type="checkbox" id="cmCAnon" checked${b.forceAnon ? " disabled" : ""}> 익명</label>
      <button class="btn" type="submit">등록</button>
    </form>`;
  replyTo = null;

  // 댓글 쓰기 (답글이면 replyTo 아래에)
  $("cmCForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const body = $("cmCText").value.trim();
    if (!body) return;
    const anon = $("cmCAnon").checked;
    if (!anon && !ensureNick()) return;
    p.comments.push({ id: newId(), who: "me", body, at: Date.now(), parent: replyTo, anon, nick: anon ? "" : db.nick, mine: true });
    saveCommunity(db);
    toast("💬 댓글을 달았어요");
    renderPost(p.id);
    const list = document.querySelectorAll(".cm-comments li");
    if (list.length) list[list.length - 1].scrollIntoView({ block: "nearest" });
  });
  // 답글 버튼
  document.querySelector(".cm-comments").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const cid = btn.closest("li").dataset.cid;
    if (btn.dataset.act === "del") {
      if (!confirm("댓글을 삭제할까요?")) return;
      const c = p.comments.find((x) => x.id === cid);
      // 답글이 달린 댓글은 자리만 남기고 내용만 지워요 (대화 흐름 유지)
      if (p.comments.some((x) => x.parent === cid)) { c.deleted = true; c.body = ""; }
      else p.comments = p.comments.filter((x) => x.id !== cid);
      saveCommunity(db);
      renderPost(p.id);
      return;
    }
    if (btn.dataset.act === "reply") {
      replyTo = cid;
      $("cmReplying").hidden = false;
      $("cmCText").placeholder = "답글을 입력하세요";
      $("cmCText").focus();
    }
  });
  if (p.mine) $("cmDel").onclick = () => {
    if (!confirm("이 글을 삭제할까요? 댓글도 함께 사라져요.")) return;
    db.posts = db.posts.filter((x) => x.id !== p.id);
    db.liked = db.liked.filter((x) => x !== p.id);
    db.scrapped = db.scrapped.filter((x) => x !== p.id);
    saveCommunity(db);
    toast("🗑 글을 삭제했어요");
    location.hash = `#b/${p.board}`;
  };
  $("cmReplyCancel").onclick = () => {
    replyTo = null;
    $("cmReplying").hidden = true;
    $("cmCText").placeholder = "댓글을 입력하세요";
  };
  // 공감은 한 번만, 다시 누르면 취소 / 스크랩은 내 활동에서 모아 봐요
  $("cmLike").onclick = () => {
    toggle(db.liked, p.id);
    if (db.liked.includes(p.id)) toast("♥ 공감했어요");
    saveCommunity(db);
    renderPost(p.id);
    renderSide();
  };
  $("cmScrap").onclick = () => {
    toggle(db.scrapped, p.id);
    toast(db.scrapped.includes(p.id) ? "⭐ 스크랩했어요" : "스크랩을 취소했어요");
    saveCommunity(db);
    renderPost(p.id);
  };
  renderBoards(b.id);
}
function toggle(arr, id) {
  const i = arr.indexOf(id);
  if (i === -1) arr.push(id); else arr.splice(i, 1);
}

// ---------- 글쓰기 ----------
function renderWrite(boardId) {
  const b = boardOf(boardId) || BOARDS[0];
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
      <p class="rules">· 다른 사람을 비방하거나 개인정보(실명·연락처·학번)를 올리지 말아 주세요.<br>· 장터 글은 거래 장소를 사람 많은 곳으로 정해 주세요.</p>
    </form>`;
  const syncAnon = () => {
    const force = boardOf($("wBoard").value).forceAnon;
    $("wAnon").disabled = !!force;
    if (force) $("wAnon").checked = true;
  };
  $("wBoard").addEventListener("change", syncAnon);
  syncAnon();
  $("wBody").addEventListener("input", () => ($("wCount").textContent = `${$("wBody").value.length} / 2000`));
  $("cmWrite").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = $("wTitle").value.trim(), body = $("wBody").value.trim();
    if (!title || !body) { toast("제목과 내용을 모두 써 주세요"); return; }
    const anon = $("wAnon").checked;
    if (!anon && !ensureNick()) return;
    const post = { id: newId(), board: $("wBoard").value, title, body, at: Date.now(), likes: 0,
      who: "me", anon, nick: anon ? "" : db.nick, mine: true, comments: [] };
    db.posts.push(post);
    saveCommunity(db);
    toast("✅ 글을 올렸어요");
    location.hash = `#p/${post.id}`;
  });
  renderBoards(b.id);
  $("wTitle").focus();
}

// ---------- 오른쪽: 내 정보, HOT, 최신 글 ----------
function renderSide() {
  const mini = (p) => `<li><a href="#p/${p.id}"><span class="t">${esc(p.title)}</span>
    <small>${boardOf(p.board).name} · <span class="like">♥ ${likesOf(p)}</span> · 💬 ${p.comments.length}</small></a></li>`;
  const hot = db.posts.filter(isHot).sort((a, b) => likesOf(b) - likesOf(a)).slice(0, 4);
  const recent = [...db.posts].sort((a, b) => b.at - a.at).slice(0, 5);
  $("cmSide").innerHTML = `
    <div class="card">
      <div class="cm-me"><div class="cm-avatar">🦁</div>
        <div><b>${db.nick ? esc(db.nick) : "닉네임 없음"}</b><small>익명 글은 닉네임이 보이지 않아요</small></div></div>
      <button class="chip" id="cmNick" style="margin-top:10px;width:100%">${db.nick ? "닉네임 바꾸기" : "닉네임 정하기"}</button>
      <div class="cm-me-links">
        <a href="#my/posts">✍️ 내 글</a><a href="#my/comments">💬 댓글</a><a href="#my/scrap">⭐ 스크랩</a>
      </div>
    </div>
    <div class="card"><h4>🔥 HOT 게시물 <a href="#hot">더 보기</a></h4>
      <ul class="cm-mini">${hot.length ? hot.map(mini).join("") : `<li><small>아직 없어요</small></li>`}</ul></div>
    <div class="card"><h4>🕒 최신 글</h4><ul class="cm-mini">${recent.map(mini).join("")}</ul></div>`;
  $("cmNick").onclick = () => {
    const n = (prompt("닉네임 (최대 10자)", db.nick) || "").trim().slice(0, 10);
    if (!n) return;
    db.nick = n;
    saveCommunity(db);
    toast("닉네임을 바꿨어요");
    renderSide();
  };
}

// ---------- 주소에 따라 화면 고르기 ----------
function route() {
  const [kind, arg] = location.hash.slice(1).split("/");
  if (kind === "p") renderPost(arg);
  else if (kind === "write") renderWrite(arg);
  else if (kind === "hot") renderHot();
  else if (kind === "my") renderMy(arg);
  else if (kind === "search") renderSearch(decodeURIComponent(arg || ""));
  else renderBoard(arg || "free");
  renderSide();
  window.scrollTo({ top: 0 });
}
window.addEventListener("hashchange", route);
route();
