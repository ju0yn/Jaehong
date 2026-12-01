// 캠퍼스 소개 페이지 인터랙션

// 1) ERICA 글자에 마우스를 올리면 뜻이 보여요
const caption = document.getElementById("acroCaption");
const letters = document.querySelectorAll(".acro span");
letters.forEach((el) => {
  el.addEventListener("mouseenter", () => {
    letters.forEach((l) => l.classList.remove("on"));
    el.classList.add("on");
    caption.textContent = el.dataset.word;
  });
});
// 처음엔 글자를 하나씩 자동으로 보여주기
let auto = 0;
const autoTimer = setInterval(() => {
  letters.forEach((l) => l.classList.remove("on"));
  if (auto < letters.length) {
    letters[auto].classList.add("on");
    caption.textContent = letters[auto].dataset.word;
    auto++;
  } else {
    caption.textContent = "Education · Research · Industry · Cluster at Ansan";
    clearInterval(autoTimer);
  }
}, 700);
document.querySelector(".acro").addEventListener("mouseenter", () => clearInterval(autoTimer));

// 2) 숫자가 0부터 올라가는 애니메이션
function countUp(el) {
  const target = Number(el.dataset.count);
  const start = performance.now();
  const dur = 1400;
  function step(now) {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(target * eased).toLocaleString();
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// 3) 스크롤해서 화면에 들어오면 나타나기 + 숫자 세기
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("shown");
    const num = e.target.querySelector("[data-count]");
    if (num) countUp(num);
    io.unobserve(e.target);
  });
}, { threshold: 0.2 });
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 6) * 70}ms`;
  io.observe(el);
});

// 4) 연혁 카드 좌우 넘기기 버튼
const history = document.getElementById("history");
document.querySelectorAll(".arrow").forEach((btn) => {
  btn.onclick = () => history.scrollBy({ left: Number(btn.dataset.dir) * 420, behavior: "smooth" });
});
