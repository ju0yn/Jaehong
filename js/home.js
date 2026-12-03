// 메인 화면: 오늘 날짜와 오늘의 학식 (data/menu-week.json, scripts/fetch-menu.mjs로 갱신)
(function () {
  const $ = (id) => document.getElementById(id);
  // 한국 시간 기준 오늘 (외국에서 열어도 학교 날짜로)
  const kst = new Date(Date.now() + 9 * 3600 * 1000);
  const today = kst.toISOString().slice(0, 10);
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  $("todayDate").textContent = `${kst.getUTCFullYear()}년 ${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일 ${days[kst.getUTCDay()]}요일`;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // "알떡함박스테이크 Hamburg Steak" → 한글 이름과 영어 이름 나누기
  const split = (name) => {
    const m = String(name).match(/^(.*?[가-힣\]\)][^A-Za-z]*?)\s+(\(?[A-Za-z].*)$/);
    return m ? [m[1].trim(), m[2].replace(/^\((.*)\)$/, "$1").trim()] : [String(name).trim(), ""];
  };
  const ORDER = { 조식: 0, 중식: 1, 석식: 2 };

  function empty(msg) {
    $("mealTabs").innerHTML = "";
    $("mealInfo").textContent = "";
    $("mealList").innerHTML = `<li class="meal-empty" style="display:block">${msg}</li>`;
  }

  fetch("data/menu-week.json?d=" + today)
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((data) => {
      const items = (data.days && data.days[today]) || [];
      if (!items.length) {
        const dow = kst.getUTCDay();
        empty(dow === 0 || dow === 6 ? "주말이라 오늘은 운영하는 학식 정보가 없어요." : "오늘 학식 정보가 아직 올라오지 않았어요. HY-SQUARE에서 확인해 주세요.");
        return;
      }
      const places = [...new Set(items.map((m) => m.place))];
      let sel = 0;
      const render = () => {
        $("mealTabs").innerHTML = places.map((p, i) =>
          `<button type="button" role="tab" aria-selected="${i === sel}" data-i="${i}">${esc(p)}</button>`).join("");
        const name = places[sel];
        const info = (data.places && data.places[name]) || {};
        $("mealInfo").textContent = [info.location, info.hours].filter(Boolean).join(" · ");
        $("mealList").innerHTML = items.filter((m) => m.place === name)
          .sort((a, b) => (ORDER[a.meal] ?? 9) - (ORDER[b.meal] ?? 9))
          .map((m) => {
            const [ko, en] = split(m.name);
            return `<li><span class="kind">${esc(m.meal)}</span>
              <span class="name"><b>${esc(ko)}</b>${en ? `<small>${esc(en)}</small>` : ""}</span>
              <span class="h-price">${m.price ? Number(m.price).toLocaleString() + "원" : ""}</span></li>`;
          }).join("");
      };
      $("mealTabs").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-i]");
        if (b) { sel = +b.dataset.i; render(); }
      });
      render();
    })
    .catch(() => empty("학식 정보를 불러오지 못했어요. HY-SQUARE에서 확인해 주세요."));
})();
