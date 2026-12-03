// 모든 페이지 공통 기능

// 1) 맨 위로 버튼: 아래로 스크롤하면 나타나요
(function () {
  const btn = document.createElement("button");
  btn.className = "to-top";
  btn.setAttribute("aria-label", "맨 위로");
  btn.textContent = "↑";
  btn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  document.body.appendChild(btn);
  const toggle = () => btn.classList.toggle("show", window.scrollY > 400);
  window.addEventListener("scroll", toggle, { passive: true });
  toggle();
})();

// 2) 좁은 화면에서 옆으로 밀어 보는 메뉴: 지금 페이지 메뉴를 가운데로 + 숨은 메뉴가 있으면 가장자리를 흐리게
(function () {
  const ul = document.querySelector(".nav ul, .gnb");
  if (!ul) return;
  const active = ul.querySelector("a.active, a[aria-current=\"page\"]");
  if (active && ul.scrollWidth > ul.clientWidth) {
    ul.scrollLeft = active.offsetLeft - ul.offsetLeft - (ul.clientWidth - active.offsetWidth) / 2;
  }
  const edges = () => {
    ul.classList.toggle("more-left", ul.scrollLeft > 4);
    ul.classList.toggle("more-right", ul.scrollLeft + ul.clientWidth < ul.scrollWidth - 4);
  };
  ul.addEventListener("scroll", edges, { passive: true });
  window.addEventListener("resize", edges);
  edges();
})();

// 3) 푸터에 올해 연도 표시
document.querySelectorAll("footer").forEach((f) => {
  f.innerHTML = f.innerHTML.replace("©", `© ${new Date().getFullYear()}`);
});


// 4) ERICAi (ERICA LIFE의 AI) (Firebase 설정을 먼저 불러온 뒤 공통 위젯 실행)
(function () {
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "css/assistant.css?v=20261203f";
  document.head.appendChild(css);

  const config = document.createElement("script");
  config.src = "js/firebase-config.js?v=20261202c";
  config.onload = () => {
    // 도우미(마크다운·내 기록·사이트 기능) → ERICAi 순서로 불러와요
    const tools = document.createElement("script");
    tools.src = "js/assistant-tools.js?v=20261203e";
    tools.onload = () => {
      const assistant = document.createElement("script");
      assistant.src = "js/assistant.js?v=20261203e";
      document.body.appendChild(assistant);
    };
    document.body.appendChild(tools);
  };
  config.onerror = () => console.warn("ERICA LIFE AI: Firebase 설정을 불러오지 못했습니다.");
  document.body.appendChild(config);
})();


// 5) 앱(PWA): 서비스 워커 등록 + '앱으로 설치' 버튼
(function () {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch((e) => console.warn("앱 오프라인 준비 실패", e)));
  }
  const buttons = [...document.querySelectorAll("[data-install]")];
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (!buttons.length || standalone) return;
  const show = (on) => buttons.forEach((b) => (b.hidden = !on));

  // 안드로이드·PC 크롬/엣지: 브라우저가 설치 창을 띄워 줘요
  let deferred = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; show(true); });
  window.addEventListener("appinstalled", () => { deferred = null; show(false); });

  // 아이폰·아이패드 사파리: 설치 창이 없어서 방법을 안내해요
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) show(true);

  function iosTip() {
    let tip = document.querySelector(".install-tip");
    if (!tip) {
      tip = document.createElement("div");
      tip.className = "install-tip";
      tip.setAttribute("role", "dialog");
      tip.setAttribute("aria-label", "홈 화면에 추가하는 방법");
      tip.innerHTML = `<b>ERICA LIFE를 앱처럼 쓰기</b>
        <ol><li>사파리 아래쪽 <b>공유</b> 버튼을 눌러요</li><li><b>홈 화면에 추가</b>를 골라요</li><li>오른쪽 위 <b>추가</b>를 누르면 끝!</li></ol>
        <button type="button">알겠어요</button>`;
      tip.querySelector("button").onclick = () => tip.remove();
      document.body.appendChild(tip);
    }
  }
  buttons.forEach((b) => b.addEventListener("click", async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null; show(false);
    } else if (ios) iosTip();
  }));
})();
