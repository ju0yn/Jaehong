// ---------- 커뮤니티 화면 ----------
// 주소(#)로 화면을 바꿔요:  #b/free = 자유게시판, #p/<글id> = 글 보기

let db = loadCommunity();
saveCommunity(db);   // 첫 방문이면 예시 글을 저장해 둬요

const $ = (id) => document.getElementById(id);

// 글 하나 찾기
const postOf = (id) => db.posts.find((p) => p.id === id);
const likesOf = (p) => p.likes + (db.liked.includes(p.id) ? 1 : 0);

// 글쓴이 이름: 익명이면 "익명", 아니면 닉네임
function writerName(p) {
  return p.anon ? "익명" : esc(p.nick || "닉네임 없음");
}

// ---------- 왼쪽 게시판 목록 ----------
function renderBoards(current) {
  const count = (id) => db.posts.filter((p) => p.board === id).length;
  $("cmBoards").innerHTML = `
    <div class="cm-board-group">
      <h4>게시판</h4>
      <ul>${BOARDS.map((b) => `
        <li><a href="#b/${b.id}" class="${current === b.id ? "on" : ""}">${b.icon} ${b.name}<small>${count(b.id)}</small></a></li>`).join("")}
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
    </div>
    <ul class="cm-list">${list.length ? list.map((p) => postItem(p, false)).join("") :
      `<li class="cm-empty">아직 글이 없어요. 첫 글을 남겨 보세요!</li>`}</ul>`;
  renderBoards(b.id);
}

// ---------- 글 보기 ----------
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
      <div class="who ${c.who === p.who ? "writer" : ""}">${names[c.who]}</div>
      <div class="txt">${esc(c.body)}</div>
      <div class="row"><span>${timeAgo(c.at)}</span></div>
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
      <div class="cm-meta"><span class="like">♥ ${likesOf(p)}</span><span class="cmt">💬 ${p.comments.length}</span></div>
    </article>
    <ul class="cm-comments">${renderComments(p)}</ul>`;
  renderBoards(b.id);
}

// ---------- 주소에 따라 화면 고르기 ----------
function route() {
  const [kind, arg] = location.hash.slice(1).split("/");
  if (kind === "p") renderPost(arg);
  else renderBoard(arg || "free");
  window.scrollTo({ top: 0 });
}
window.addEventListener("hashchange", route);
route();
