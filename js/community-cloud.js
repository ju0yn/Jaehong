// ---------- 커뮤니티 저장소: Firebase (모두에게 보여요) ----------
// js/firebase-config.js 에 설정값이 있을 때만 동작해요. 없으면 아무것도 하지 않아요.
//
// 익명 보호 방법
//  - 글·댓글에는 로그인 계정 ID(uid)를 저장하지 않아요.
//  - 대신 "uid|글id"를 SHA-256으로 바꾼 값(who)을 저장해요. 같은 글 안에서는 같은 사람이 같은 값이라
//    익명1·익명2 번호를 붙일 수 있고, 글이 다르면 값이 완전히 달라져서 다른 글과 연결할 수 없어요.
//  - 이 값이 진짜인지는 서버 보안 규칙(firestore.rules)이 같은 방식으로 계산해서 확인해요.

const SDK = "13.4.0";
const cfg = window.FIREBASE_CONFIG;
if (cfg) {
  init().catch((e) => {
    console.error("Firebase 연결 실패", e);
    const main = document.getElementById("cmMain");
    if (main) main.innerHTML = `<div class="cm-empty">⚠️ 서버에 연결하지 못했어요. 새로고침해 주세요.</div>`;
    const notice = document.querySelector(".cm-notice");
    if (notice) notice.textContent = "⚠️ 지금은 에리카 광장 서버에 연결할 수 없어요. 학교·회사 와이파이에서 막혀 있을 수도 있어요.";
  });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

async function init() {
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-auth.js`),
  ]);
  const { getFirestore, collection, doc, query, orderBy, limit, onSnapshot, writeBatch,
    serverTimestamp, increment, getDoc, getDocs, setDoc, deleteDoc, addDoc, updateDoc } = fs;
  const { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, onAuthStateChanged } = au;

  const app = initializeApp(cfg);
  const db = getFirestore(app);
  const auth = getAuth(app);

  const listeners = [];
  const emit = () => listeners.forEach((f) => f());
  const state = {
    mode: "cloud", ready: false, user: null, admin: false, nick: "",
    posts: [], comments: {}, liked: new Set(), scrapped: new Set(), myPosts: new Set(), myCommented: new Set(),
  };

  // 글마다 다른 나의 who 값 (로그인한 동안 기억)
  const whoCache = new Map();
  async function whoFor(postId) {
    if (!state.user) return null;
    const key = state.user.uid + "|" + postId;
    if (!whoCache.has(key)) whoCache.set(key, await sha256Hex(key));
    return whoCache.get(key);
  }
  const ts = (v) => (v && v.toMillis ? v.toMillis() : Date.now());
  const userRef = () => doc(db, "users", state.user.uid);
  const needUser = () => { if (!state.user) throw new Error("login-required"); };

  // ---------- 글 목록 (최근 150개, 실시간) ----------
  onSnapshot(query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(150)), (snap) => {
    state.posts = snap.docs.map((d) => {
      const x = d.data({ serverTimestamps: "estimate" });
      return {
        id: d.id, board: x.board, title: x.title || "", body: x.body || "", at: ts(x.createdAt), who: x.who,
        anon: !!x.anon, nick: x.nick || "", likes: x.likeCount || 0, commentCount: x.commentCount || 0,
        deleted: !!x.deleted, sample: false, mine: state.myPosts.has(d.id),
        hot: typeof x.hot === "boolean" ? x.hot : null, hotAt: x.hotAt ? ts(x.hotAt) : 0,
      };
    });
    state.ready = true;
    emit();
  }, (err) => {
    console.error(err);
    state.ready = true;
    emit();
  });

  // ---------- 지금 보고 있는 글의 댓글 (실시간) ----------
  let watching = null, unwatch = null;
  async function watchComments(postId, force) {
    if (watching === postId && !force) return;
    if (unwatch) unwatch();
    watching = postId;
    const w = await whoFor(postId);
    // 내가 이 글에 공감했는지, 내가 쓴 글인지 확인
    if (w) {
      const p = state.posts.find((x) => x.id === postId);
      if (p && p.who === w) p.mine = true;
      try {
        const like = await getDoc(doc(db, "posts", postId, "likes", w));
        if (like.exists()) state.liked.add(postId); else state.liked.delete(postId);
      } catch (e) { /* 무시 */ }
    }
    unwatch = onSnapshot(query(collection(db, "posts", postId, "comments"), orderBy("createdAt")), (snap) => {
      state.comments[postId] = snap.docs.map((d) => {
        const x = d.data({ serverTimestamps: "estimate" });
        return { id: d.id, who: x.who, body: x.body || "", at: ts(x.createdAt), parent: x.parent || null,
          anon: !!x.anon, nick: x.nick || "", deleted: !!x.deleted, mine: !!w && x.who === w };
      });
      emit();
    }, (err) => console.error(err));
  }

  // ---------- 로그인 상태와 내 정보 ----------
  let mine = [];
  onAuthStateChanged(auth, async (user) => {
    mine.forEach((f) => f());
    mine = [];
    state.user = user ? { uid: user.uid } : null;
    state.admin = false;
    state.nick = "";
    state.liked = new Set();
    state.scrapped = new Set();
    state.myPosts = new Set();
    state.myCommented = new Set();
    state.posts.forEach((p) => (p.mine = false));
    if (user) {
      const uid = user.uid;
      mine.push(onSnapshot(doc(db, "users", uid), (d) => { state.nick = (d.exists() && d.data().nick) || ""; emit(); }));
      const ids = (name, set) => mine.push(onSnapshot(collection(db, "users", uid, name), (snap) => {
        set.clear();
        snap.docs.forEach((d) => set.add(d.id));
        state.posts.forEach((p) => (p.mine = state.myPosts.has(p.id) || p.mine));
        emit();
      }));
      ids("scraps", state.scrapped);
      ids("myposts", state.myPosts);
      ids("mycomments", state.myCommented);
      try { state.admin = (await getDoc(doc(db, "admins", uid))).exists(); } catch (e) { state.admin = false; }
    }
    if (watching) watchComments(watching, true);
    emit();
  });

  const store = {
    state,
    onChange: (f) => listeners.push(f),
    watchComments: (id) => watchComments(id),
    async signIn() {
      const provider = new GoogleAuthProvider();
      try { await signInWithPopup(auth, provider); }
      catch (e) {
        // 팝업이 막히면 페이지 이동 방식으로 다시 시도
        if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) await signInWithRedirect(auth, provider);
        else if (!(e && e.code === "auth/popup-closed-by-user")) throw e;
      }
    },
    signOut: () => signOut(auth),
    async setNick(n) {
      needUser();
      await setDoc(userRef(), { nick: n }, { merge: true });
      state.nick = n;   // 서버 알림을 기다리지 않고 바로 반영 (바로 이어서 쓰는 글에 닉네임이 빠지지 않게)
      emit();
    },
    async addPost({ board, title, body, anon }) {
      needUser();
      const ref = doc(collection(db, "posts"));
      const b = writeBatch(db);
      b.set(ref, { board, title, body, anon, nick: anon ? "" : state.nick, who: await whoFor(ref.id),
        createdAt: serverTimestamp(), likeCount: 0, commentCount: 0, deleted: false });
      b.set(userRef(), { lastWrite: serverTimestamp() }, { merge: true });   // 마지막으로 쓴 시각 (게시판은 연달아 써도 막지 않아요)
      b.set(doc(db, "users", state.user.uid, "myposts", ref.id), { at: serverTimestamp() });
      await b.commit();
      return ref.id;
    },
    async deletePost(id) {
      needUser();
      const b = writeBatch(db);
      // 글은 지우지 않고 내용을 비워요 (달린 댓글이 갈 곳을 잃지 않게)
      b.update(doc(db, "posts", id), { title: "", body: "", deleted: true });
      if (state.myPosts.has(id)) b.delete(doc(db, "users", state.user.uid, "myposts", id));
      await b.commit();
    },
    // 관리자: HOT 게시판에 올리기(true) / 내리기(false)
    async setHot(id, on) {
      needUser();
      await updateDoc(doc(db, "posts", id), { hot: !!on, hotAt: serverTimestamp() });
    },
    async toggleLike(id) {
      needUser();
      const w = await whoFor(id);
      const likeRef = doc(db, "posts", id, "likes", w);
      const liked = (await getDoc(likeRef)).exists();
      const b = writeBatch(db);
      if (liked) b.delete(likeRef); else b.set(likeRef, {});
      b.update(doc(db, "posts", id), { likeCount: increment(liked ? -1 : 1) });
      await b.commit();
      if (liked) state.liked.delete(id); else state.liked.add(id);
      emit();
      return !liked;
    },
    async toggleScrap(id) {
      needUser();
      const ref = doc(db, "users", state.user.uid, "scraps", id);
      if (state.scrapped.has(id)) { await deleteDoc(ref); return false; }
      await setDoc(ref, { at: serverTimestamp() });
      return true;
    },
    async addComment(postId, { body, anon, parent }) {
      needUser();
      const ref = doc(collection(db, "posts", postId, "comments"));
      const b = writeBatch(db);
      b.set(ref, { body, anon, nick: anon ? "" : state.nick, who: await whoFor(postId), parent: parent || null,
        createdAt: serverTimestamp(), deleted: false });
      b.update(doc(db, "posts", postId), { commentCount: increment(1) });
      b.set(userRef(), { lastWrite: serverTimestamp() }, { merge: true });
      b.set(doc(db, "users", state.user.uid, "mycomments", postId), { at: serverTimestamp() });
      await b.commit();
    },
    async deleteComment(postId, cid) {
      needUser();
      const list = state.comments[postId] || [];
      const ref = doc(db, "posts", postId, "comments", cid);
      // 답글이 달린 댓글은 자리만 남기고 내용만 지워요
      if (list.some((x) => x.parent === cid)) { const b = writeBatch(db); b.update(ref, { body: "", deleted: true }); await b.commit(); return; }
      const b = writeBatch(db);
      b.delete(ref);
      b.update(doc(db, "posts", postId), { commentCount: increment(-1) });
      b.set(userRef(), { lastWrite: serverTimestamp() }, { merge: true });
      await b.commit();
    },
    async report(postId, commentId, reason) {
      needUser();
      await addDoc(collection(db, "reports"), { postId, commentId: commentId || null, reason, createdAt: serverTimestamp() });
    },
    async loadReports() {
      const snap = await getDocs(query(collection(db, "reports"), orderBy("createdAt", "desc"), limit(100)));
      return snap.docs.map((d) => { const x = d.data(); return { id: d.id, postId: x.postId, commentId: x.commentId, reason: x.reason, at: ts(x.createdAt) }; });
    },
    resolveReport: (id) => deleteDoc(doc(db, "reports", id)),
    async loadBugs() {
      const snap = await getDocs(query(collection(db, "bugReports"), orderBy("createdAt", "desc"), limit(100)));
      return snap.docs.map((d) => { const x = d.data(); return { id: d.id, page: x.page || "", kind: x.kind, text: x.text || "", context: x.context || "", ua: x.ua || "", at: ts(x.createdAt) }; });
    },
    resolveBug: (id) => deleteDoc(doc(db, "bugReports", id)),
  };

  window.dispatchEvent(new CustomEvent("cm-cloud-ready", { detail: store }));
}
