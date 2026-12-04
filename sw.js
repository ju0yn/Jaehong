// ERICA LIFE 앱(PWA) 서비스 워커
// - 한 번 열어 본 페이지·스타일·스크립트·사진을 저장해 두고, 인터넷이 끊겨도 열리게 해요.
// - 페이지(HTML)와 학식 데이터는 '인터넷 먼저': 연결되면 항상 최신, 끊기면 저장해 둔 것.
// - CSS·JS·사진은 '저장본 먼저 보여 주고 뒤에서 새로 받기'라 빠르게 열려요.
// - 다른 사이트(Firebase, 지도 타일, 글꼴 CDN)는 건드리지 않아요.
// 사이트를 크게 바꿨을 때 VERSION을 올리면 예전 저장본이 지워져요.
const VERSION = "erica-life-v3";
const PAGES = ["./", "index.html", "about.html", "study.html", "timetable.html", "grade.html",
  "food.html", "community.html", "game.html", "ai.html", "404.html",
  "images/main.jpg", "images/app/icon-192.png", "images/ericai-logo.svg", "images/ericai-icon.svg", "favicon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PAGES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  const fresh = req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname.includes("/data/");
  if (fresh) {
    // 인터넷 먼저 → 실패하면 저장본 → 그것도 없으면 메인
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req, { ignoreSearch: req.mode === "navigate" })
          .then((hit) => hit || caches.match("index.html")))
    );
    return;
  }
  // 저장본 먼저 보여 주고, 뒤에서 새로 받아 저장
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; })
        .catch(() => hit);
      return hit || net;
    })
  );
});
