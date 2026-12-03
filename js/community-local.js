// ---------- 커뮤니티 저장소: 이 브라우저(localStorage) ----------
// Firebase 설정이 없을 때 쓰는 저장소예요. community-cloud.js 와 같은 모양(함수 이름)으로 만들어서
// 화면 코드(community.js)는 어느 저장소인지 몰라도 똑같이 동작해요.

function createLocalStore() {
  let d = loadCommunity();
  saveCommunity(d);   // 첫 방문이면 예시 글을 저장해 둬요
  const listeners = [];

  // 화면이 읽는 모양 (state)
  const state = {
    mode: "local", ready: true, user: { local: true }, admin: false, nick: "",
    posts: [], comments: {}, liked: new Set(), scrapped: new Set(), myPosts: new Set(), myCommented: new Set(),
  };

  function sync() {
    state.nick = d.nick;
    state.liked = new Set(d.liked);
    state.scrapped = new Set(d.scrapped);
    state.posts = d.posts.map((p) => ({
      id: p.id, board: p.board, title: p.title, body: p.body, at: p.at, who: p.who,
      anon: p.anon, nick: p.nick || "", sample: !!p.sample, mine: !!p.mine, deleted: false,
      likes: p.likes + (state.liked.has(p.id) ? 1 : 0),
      commentCount: p.comments.length,
    }));
    state.comments = {};
    d.posts.forEach((p) => (state.comments[p.id] = p.comments.map((c) => ({ ...c, mine: !!c.mine }))));
    state.myPosts = new Set(d.posts.filter((p) => p.mine).map((p) => p.id));
    state.myCommented = new Set(d.posts.filter((p) => p.comments.some((c) => c.mine && !c.deleted)).map((p) => p.id));
  }
  function commit() {
    saveCommunity(d);
    sync();
    listeners.forEach((f) => f());
  }
  const raw = (id) => d.posts.find((p) => p.id === id);
  sync();

  return {
    state,
    onChange: (f) => listeners.push(f),
    watchComments() { /* 로컬은 글과 댓글을 한꺼번에 가지고 있어서 할 일이 없어요 */ },
    async signIn() {}, async signOut() {},
    async setNick(n) { d.nick = n; commit(); },
    async addPost({ board, title, body, anon }) {
      const post = { id: newId(), board, title, body, at: Date.now(), likes: 0, who: "me", anon,
        nick: anon ? "" : d.nick, mine: true, comments: [] };
      d.posts.push(post);
      commit();
      return post.id;
    },
    async deletePost(id) {
      d.posts = d.posts.filter((p) => p.id !== id);
      d.liked = d.liked.filter((x) => x !== id);
      d.scrapped = d.scrapped.filter((x) => x !== id);
      commit();
    },
    async toggleLike(id) {
      const i = d.liked.indexOf(id);
      if (i === -1) d.liked.push(id); else d.liked.splice(i, 1);
      commit();
      return i === -1;
    },
    async toggleScrap(id) {
      const i = d.scrapped.indexOf(id);
      if (i === -1) d.scrapped.push(id); else d.scrapped.splice(i, 1);
      commit();
      return i === -1;
    },
    async addComment(postId, { body, anon, parent }) {
      raw(postId).comments.push({ id: newId(), who: "me", body, at: Date.now(), parent: parent || null, anon,
        nick: anon ? "" : d.nick, mine: true });
      commit();
    },
    async deleteComment(postId, cid) {
      const p = raw(postId);
      const c = p.comments.find((x) => x.id === cid);
      // 답글이 달린 댓글은 자리만 남기고 내용만 지워요 (대화 흐름 유지)
      if (p.comments.some((x) => x.parent === cid)) { c.deleted = true; c.body = ""; }
      else p.comments = p.comments.filter((x) => x.id !== cid);
      commit();
    },
    async report() { /* 혼자 쓰는 로컬 모드에서는 신고할 곳이 없어요 */ },
  };
}
