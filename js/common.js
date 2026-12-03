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

// 2) 푸터에 올해 연도 표시
document.querySelectorAll("footer").forEach((f) => {
  f.innerHTML = f.innerHTML.replace("©", `© ${new Date().getFullYear()}`);
});
