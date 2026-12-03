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


// 5) 폰 화면: 메뉴 서랍(☰)과 아래 탭 바를 만들어요. 보이는 건 css/mobile.css가 폭 640px 이하에서만.
(function () {
  const head = document.querySelector(".home-head .h-wrap");
  const gnb = document.querySelector(".gnb");
  if (!head || !gnb) return;
  const here = location.pathname.split("/").pop() || "index.html";
  const cur = (href) => (href === here ? ' aria-current="page"' : "");
  const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  // 머리줄 오른쪽 메뉴 버튼
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "m-menu-btn";
  btn.setAttribute("aria-label", "전체 메뉴");
  btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = icon('<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor"/>');
  head.appendChild(btn);

  // 서랍: PC 메뉴 + 맨 위 학교 링크 줄을 그대로 옮겨 담아요
  const links = [...gnb.querySelectorAll("a")].filter((a) => !a.classList.contains("ericai-link"));
  const ext = [...document.querySelectorAll('.util nav[aria-label="학교 사이트"] a')];
  const drawer = document.createElement("aside");
  drawer.className = "m-drawer";
  drawer.id = "mDrawer";
  drawer.setAttribute("aria-label", "전체 메뉴");
  drawer.innerHTML = `
    <div class="m-drawer-head"><b>ERICA LIFE</b><button type="button" data-m-close aria-label="메뉴 닫기">×</button></div>
    <a class="m-ai" href="ai.html"><img class="icon" src="images/ericai-icon.svg" alt="">
      <span><img class="logo" src="images/ericai-logo-white.svg" alt="ERICAi">공부·글쓰기·학교생활 무엇이든 물어보세요</span></a>
    <h3>MENU</h3>
    <ul><li><a href="index.html"${cur("index.html")}>홈</a></li>${links.map((a) => `<li><a href="${a.getAttribute("href")}"${cur(a.getAttribute("href"))}>${a.textContent.trim()}</a></li>`).join("")}</ul>
    ${ext.length ? `<h3>학교 사이트</h3><ul class="m-ext">${ext.map((a) => `<li><a href="${a.href}" target="_blank" rel="noopener">${a.textContent.trim()}</a></li>`).join("")}</ul>` : ""}
    <div class="m-drawer-foot">
      <a href="community.html">커뮤니티 로그인</a>
      <button type="button" data-install hidden>앱으로 설치</button>
      <button type="button" data-bug-report>오류 신고</button>
    </div>`;
  const scrim = document.createElement("div");
  scrim.className = "m-scrim";
  document.body.append(scrim, drawer);
  btn.setAttribute("aria-controls", drawer.id);

  const root = document.documentElement;
  const setOpen = (on) => {
    root.classList.toggle("m-open", on);
    btn.setAttribute("aria-expanded", String(on));
    if (on) drawer.querySelector("[data-m-close]").focus();
  };
  btn.onclick = () => setOpen(true);
  scrim.onclick = () => setOpen(false);
  drawer.querySelector("[data-m-close]").onclick = () => { setOpen(false); btn.focus(); };
  drawer.addEventListener("click", (e) => { if (e.target.closest("[data-bug-report], [data-install]")) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("m-open")) { setOpen(false); btn.focus(); } });

  // 아래 탭 바: 자주 쓰는 다섯 곳
  const tabs = [
    ["index.html", "홈", icon('<path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1z"/>')],
    ["timetable.html", "시간표", icon('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>')],
    ["study.html", "공부", icon('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>')],
    ["food.html", "맛집", icon('<path d="M12 21s-7-6.2-7-12a7 7 0 0114 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>')],
    ["ai.html", "ERICAi", '<img src="images/ericai-icon.svg" alt="">'],
  ];
  const bar = document.createElement("nav");
  bar.className = "m-tabbar";
  bar.setAttribute("aria-label", "자주 쓰는 메뉴");
  bar.innerHTML = tabs.map(([href, label, svg]) => `<a href="${href}"${cur(href)}${href === "ai.html" ? ' data-m-ai' : ""}>${svg}<span>${label}</span></a>`).join("");
  document.body.appendChild(bar);

  // ERICAi 탭: 다른 페이지에서는 지금 화면 위에 대화창을 열고 닫아요 (ERICAi 페이지에서는 그냥 이동)
  const aiTab = bar.querySelector("[data-m-ai]");
  aiTab.addEventListener("click", (e) => {
    const launcher = document.querySelector(".ai-launcher");
    if (here === "ai.html" || !launcher) return;
    e.preventDefault();
    launcher.click();
    setTimeout(() => aiTab.classList.toggle("on", !!document.querySelector(".ai-panel.open")), 0);
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest(".ai-panel [data-close]")) aiTab.classList.remove("on");
  });

  root.classList.add("m-ready");
})();


// 6) 앱(PWA): 서비스 워커 등록 + '앱으로 설치' 버튼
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
