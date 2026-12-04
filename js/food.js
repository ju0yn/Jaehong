// 맛집 지도 기능 (데이터는 food-data.js)
// 지도 마커나 아래 목록을 누르면 오른쪽 상세 카드에 가게 정보가 나타나요.

const ERICA = [37.2966682, 126.8350067];   // 한양대학교 ERICA (한양대학로 55)
const STATION = [37.3098821, 126.8538261]; // 한대앞역
const JUNGANG = [37.3160302, 126.8385294]; // 중앙역 (중앙동)

// 가장 가까운 기준점(캠퍼스·한대앞역·중앙역)과 도보 시간
const PLACES = [
  { name: "캠퍼스", icon: "🏫", pos: ERICA },
  { name: "한대앞역", icon: "🚇", pos: STATION },
  { name: "중앙역", icon: "🚉", pos: JUNGANG },
];

const $ = (id) => document.getElementById(id);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// 즐겨찾기한 가게 (브라우저에 저장)
const FAV_KEY = "erica-food-favs";
const favs = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));

// 처음 화면: 캠퍼스와 한대앞역이 모두 보이게
const map = L.map("map", { zoomControl: false });
L.control.zoom({ zoomInTitle: "확대", zoomOutTitle: "축소" }).addTo(map);
map.fitBounds([ERICA, STATION, JUNGANG], { padding: [40, 40] });
// 지도 타일: 웹사이트(https)에서는 OpenStreetMap 기본 서버를 쓰고,
// 파일을 더블클릭해서 연 경우(file://)엔 기본 서버가 "403 Access blocked"를 보여줘서 OSM 프랑스 HOT 타일을 써요.
// 한쪽 서버가 응답하지 않으면 다른 쪽으로 자동으로 바꿔요.
const TILE_SERVERS = {
  osm: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }],
  hot: ["https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png", { subdomains: "abc", maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, 타일 &copy; OSM France (HOT)' }],
};
let tileLayer = null;
function useTiles(key, fallback) {
  if (tileLayer) map.removeLayer(tileLayer);
  const [url, opt] = TILE_SERVERS[key];
  tileLayer = L.tileLayer(url, opt).addTo(map);
  if (!fallback) return;
  let loaded = 0, failed = 0;
  tileLayer.on("tileload", () => loaded++);
  tileLayer.on("tileerror", () => { if (++failed === 6 && !loaded) useTiles(fallback); });
}
if (location.protocol === "file:") useTiles("hot", "osm");
else useTiles("osm", "hot");

// 페이지 레이아웃(글꼴 로딩, 스크롤바, 창 크기)이 바뀌면 지도 크기를 다시 계산
// → 이걸 안 하면 지도 일부가 회색으로 비거나 타일이 어긋나 보여요
new ResizeObserver(() => map.invalidateSize()).observe($("map"));
window.addEventListener("load", () => map.invalidateSize());

const emoji = { 한식: "🍚", 분식: "🍢", 일식: "🍣", 중식: "🥟", 카페: "☕", 고기: "🥩", 디저트: "🍰", 아시안: "🍜", 양식: "🍝" };

// 동그란 이모지 마커 (크기·기준점을 정확히 지정해야 확대/축소해도 위치가 안 어긋나요)
function pinIcon(icon, extraClass = "") {
  return L.divIcon({
    className: `pin ${extraClass}`,
    html: `<span>${icon}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    tooltipAnchor: [0, -18],
  });
}

// 가게 이름표: 마우스를 올리면 보이고, 선택된 가게는 계속 보이게
function setLabel(marker, name, always, extra = "") {
  marker.unbindTooltip();
  marker.bindTooltip(name, { direction: "top", permanent: always, className: "pin-label " + (extra || (always ? "on" : "")) });
}

const campusMarker = L.marker(ERICA, { icon: pinIcon("🏫", "landmark") }).addTo(map);
setLabel(campusMarker, "한양대 ERICA", true, "landmark");
const stationMarker = L.marker(STATION, { icon: pinIcon("🚇", "landmark") }).addTo(map);
const jungangMarker = L.marker(JUNGANG, { icon: pinIcon("🚉", "landmark") }).addTo(map);
setLabel(stationMarker, "한대앞역", true, "landmark");
setLabel(jungangMarker, "중앙역", true, "landmark");

function priceLevel(p) {
  if (p < 7000) return "💰 저렴";
  if (p < 12000) return "💰💰 보통";
  return "💰💰💰 비쌈";
}

// 거리(m)와 도보 시간(분). 도보 시간은 직선거리에 골목길 보정(1.3배)을 곱해 분당 70m로 계산
function distanceInfo(from, to) {
  const m = map.distance(from, to);
  const walk = Math.max(1, Math.round((m * 1.3) / 70));
  const text = m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m)}m`;
  return { text, walk };
}

// "닭 목살 13,000원" → ["닭 목살", "13,000원"]
function splitMenu(s) {
  const m = s.match(/^(.*)\s([\d,]+원)$/);
  return m ? [m[1], m[2]] : [s, ""];
}

// 짧은 이름 (지점명 제거) — 마커 말풍선용
function shortName(name) {
  return name.replace(/\s*(안산|한대|한양대|한대앞).*(점|역점)$/, "").replace(/\s(안산점|본점)$/, "");
}

let selected = null;

const items = restaurants.map((r, i) => {
  const icon = emoji[r.category] || "🍽️";
  const marker = L.marker([r.lat, r.lng], { icon: pinIcon(icon) });
  setLabel(marker, shortName(r.name), false);
  marker.on("click", () => select(i, false));
  return { data: r, marker, icon };
});

// 지역 바로가기: 캠퍼스(정문 앞)·한대앞역·중앙동 주변 가게들이 한 화면에 보이게
function showArea(area) {
  const near = (center) => items.filter(({ data }) => map.distance(center, [data.lat, data.lng]) < 700);
  const group =
    area === "campus" ? near(ERICA) :
    area === "station" ? near(STATION) :
    area === "jungang" ? near(JUNGANG) : items;
  const points = group.map(({ data }) => [data.lat, data.lng]);
  if (area === "campus") points.push(ERICA);
  if (area === "station") points.push(STATION);
  if (area === "jungang") points.push(JUNGANG);
  if (area === "all") points.push(ERICA, STATION, JUNGANG);
  map.fitBounds(points, { padding: [50, 50], maxZoom: 18 });
}
document.querySelectorAll("[data-area]").forEach((b) => (b.onclick = () => showArea(b.dataset.area)));

function select(i, moveMap = true) {
  selected = i;
  const { data } = items[i];
  if (moveMap) map.setView([data.lat, data.lng], 18);
  // 선택된 마커만 파란색 + 이름표 고정
  items.forEach((it, j) => {
    it.marker.setIcon(pinIcon(it.icon, j === i ? "selected" : ""));
    it.marker.setZIndexOffset(j === i ? 1000 : 0);
    setLabel(it.marker, shortName(it.data.name), j === i);
  });
  renderDetail(data);
  renderList();
  // 폰·태블릿(지도 아래에 정보 카드): 목록에서 고르면 지도로, 지도에서 고르면 정보 카드로 화면을 옮겨요
  if (matchMedia("(max-width: 860px)").matches) {
    const head = document.querySelector(".home-head");
    const top = (moveMap ? $("map") : $("detail")).getBoundingClientRect().top + scrollY - (head ? head.offsetHeight : 0) - 12;
    if (moveMap || $("detail").getBoundingClientRect().top > innerHeight * 0.6) scrollTo({ top, behavior: "smooth" });
  }
}

function nearestPlace(r) {
  return PLACES.reduce((best, pl) => (map.distance(pl.pos, [r.lat, r.lng]) < map.distance(best.pos, [r.lat, r.lng]) ? pl : best));
}
function nearestStation(r) {
  return map.distance(STATION, [r.lat, r.lng]) <= map.distance(JUNGANG, [r.lat, r.lng]) ? PLACES[1] : PLACES[2];
}

function renderDetail(r) {
  const fromCampus = distanceInfo(ERICA, [r.lat, r.lng]);
  // 캠퍼스 거리 + 둘 중 더 가까운 역(한대앞역 / 중앙역) 거리
  const st = nearestStation(r);
  const fromStation = distanceInfo(st.pos, [r.lat, r.lng]);
  const menus = (r.menus || []).map(splitMenu);
  const q = encodeURIComponent(r.name);

  $("detail").innerHTML = `
    <div class="head">
      <span class="e">${emoji[r.category] || "🍽️"}</span>
      <div>
        <h3>${r.name} <button class="fav ${favs.has(r.name) ? "on" : ""}" id="favBtn" aria-label="즐겨찾기">${favs.has(r.name) ? "★" : "☆"}</button></h3>
        <span class="badge">${r.category}</span><span class="badge">${priceLevel(r.price)}</span>
      </div>
    </div>
    <p style="margin-top:10px">${r.desc}</p>

    <div class="main-menu">
      <small>대표 메뉴</small>
      <div><b>${r.menu}</b></div>
      <div class="price">${r.price.toLocaleString()}원</div>
    </div>

    ${menus.length ? `
    <div class="section">
      <h4>🍽️ 다른 메뉴</h4>
      <table class="menu-table">
        ${menus.map(([n, p]) => `<tr><td>${n}</td><td>${p}</td></tr>`).join("")}
      </table>
    </div>` : ""}

    <div class="section">
      <h4>📍 주소</h4>
      <div>${r.address} <button class="copy" id="copyBtn">복사</button></div>
      ${r.approx ? `<small class="approx">⚠️ 지도 위치는 도로 기준으로 대략 표시했어요. 정확한 위치는 지도 앱에서 확인하세요.</small>` : ""}
    </div>

    ${r.hours || r.phone ? `
    <div class="section">
      <h4>🕐 영업 정보</h4>
      ${r.hours ? `<div>${r.hours}</div>` : ""}
      ${r.phone ? `<div>📞 <a href="tel:${r.phone.replace(/-/g, "")}" class="tel">${r.phone}</a></div>` : ""}
    </div>` : ""}

    <div class="section">
      <h4>🚶 거리</h4>
      <div class="dist">
        <div>${st.name}에서<b>도보 ${fromStation.walk}분</b>${fromStation.text}</div>
        <div>ERICA 캠퍼스에서<b>도보 ${fromCampus.walk}분</b>${fromCampus.text}</div>
      </div>
    </div>

    <div class="links">
      <a class="naver" href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">네이버 지도</a>
      <a class="kakao" href="https://map.kakao.com/?q=${q}" target="_blank" rel="noopener">카카오맵</a>
    </div>`;

  $("favBtn").onclick = () => {
    if (favs.has(r.name)) favs.delete(r.name); else favs.add(r.name);
    localStorage.setItem(FAV_KEY, JSON.stringify([...favs]));
    renderDetail(r);
    renderList();
  };

  $("copyBtn").onclick = () => copyText(r.address).then(
    () => ($("copyBtn").textContent = "복사됨 ✓"),
    () => { $("copyBtn").textContent = "복사 안 됨"; prompt("주소를 길게 눌러 복사하세요", r.address); },
  );
}

// 클립보드 복사: 권한이 없거나 지원하지 않는 브라우저(file://, 오래된 폰)는 예전 방식으로 한 번 더 시도
function copyText(text) {
  const legacy = () => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand && document.execCommand("copy");
    ta.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error("copy"));
  };
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(legacy);
  return legacy();
}

function renderPlaceholder() {
  $("detail").innerHTML = `
    <div class="placeholder">
      <div class="big">👆</div>
      <b>지도에서 가게를 눌러보세요</b>
      <span>메뉴, 가격, 주소, 역·캠퍼스까지 거리를 알려드려요.</span>
    </div>`;
}

// ---------------- 필터 ----------------
let currentFilter = "전체";

function renderFilters() {
  const cats = ["전체", ...new Set(restaurants.map((r) => r.category)), "1만원 이하", "⭐ 즐겨찾기"];
  const box = $("filters");
  box.innerHTML = "";
  cats.forEach((c) => {
    const b = document.createElement("button");
    b.className = "chip" + (c === currentFilter ? " on" : "");
    b.textContent = c;
    b.onclick = () => { currentFilter = c; renderFilters(); renderList(); updateMarkers(); };
    box.appendChild(b);
  });
}

function matches(r) {
  // 검색어: 가게 이름, 대표 메뉴, 다른 메뉴, 소개에서 찾아요
  const q = $("search").value.trim().toLowerCase();
  if (q && ![r.name, r.menu, r.desc, ...(r.menus || [])].join(" ").toLowerCase().includes(q)) return false;
  if (currentFilter === "전체") return true;
  if (currentFilter === "⭐ 즐겨찾기") return favs.has(r.name);
  if (currentFilter === "1만원 이하") return r.price <= 10000;
  return r.category === currentFilter;
}
$("search").addEventListener("input", () => { renderList(); updateMarkers(); });
$("sort").addEventListener("change", renderList);

// 오늘 뭐 먹지? — 지금 필터에 맞는 가게 중 하나를 무작위로 골라줘요
let spinning = false, resetTimer = null;
$("randomBtn").onclick = () => {
  if (spinning) return;   // 추첨 중에 또 누르면 무시 (여러 번 겹쳐 돌지 않게)
  const pool = items.map((it, i) => ({ ...it, i })).filter(({ data }) => matches(data));
  if (!pool.length) return alert("조건에 맞는 가게가 없어요!");
  const btn = $("randomBtn");
  spinning = true;
  clearTimeout(resetTimer);
  let n = 0;
  const spin = setInterval(() => {
    btn.textContent = `🎲 ${pick(pool).data.name}`;
    if (++n >= 10) {
      clearInterval(spin);
      const chosen = pick(pool);
      btn.textContent = `🎉 ${chosen.data.name}!`;
      select(chosen.i);
      spinning = false;
      resetTimer = setTimeout(() => (btn.textContent = "🎲 오늘 뭐 먹지?"), 3000);
    }
  }, 80);
};

function updateMarkers() {
  items.forEach(({ data, marker }) => {
    if (matches(data)) marker.addTo(map);
    else map.removeLayer(marker);
  });
}

// ---------------- 목록 ----------------
function renderList() {
  const list = $("foodList");
  list.innerHTML = "";
  const sortBy = $("sort").value;
  const dist = (d, from) => map.distance(from, [d.lat, d.lng]);
  const sorters = {
    price: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    campus: (a, b) => dist(a, ERICA) - dist(b, ERICA),
    station: (a, b) => dist(a, STATION) - dist(b, STATION),
    jungang: (a, b) => dist(a, JUNGANG) - dist(b, JUNGANG),
    name: (a, b) => a.name.localeCompare(b.name, "ko"),
  };
  const shown = items
    .map((it, i) => ({ ...it, i }))
    .filter(({ data }) => matches(data))
    .sort((a, b) => sorters[sortBy](a.data, b.data));

  $("count").textContent = `${shown.length}곳 · ${$("sort").selectedOptions[0].textContent}`;

  if (!shown.length) list.innerHTML = '<li class="empty">😢 조건에 맞는 가게가 없어요. 검색어나 필터를 바꿔보세요.</li>';

  shown.forEach(({ data, i }) => {
    const li = document.createElement("li");
    if (i === selected) li.className = "selected";
    const np = nearestPlace(data);
    const near = `${np.icon} ${np.name} 도보 ${distanceInfo(np.pos, [data.lat, data.lng]).walk}분`;
    li.innerHTML = `<div class="name">${emoji[data.category] || "🍽️"} ${data.name}${favs.has(data.name) ? " ⭐" : ""}</div>
      <div class="meta">${data.category} · ${data.menu}</div>
      <div><span class="price">${data.price.toLocaleString()}원</span> <small>${priceLevel(data.price)}</small></div>
      <div class="meta">${near}</div>`;
    li.onclick = () => {
      select(i);
      $("map").scrollIntoView({ behavior: "smooth", block: "center" });
    };
    list.appendChild(li);
  });
}

renderFilters();
updateMarkers();
renderList();
renderPlaceholder();

// ---------------- 🍀 지금 추천 ----------------
// 맛집 탭에 들어오면 지금 시간대(아침·점심·간식·저녁·야식)와 요일, 영업시간, 거리, 가격, 즐겨찾기를 보고
// 3곳을 골라 맨 위에 보여 줘요. 같은 시간대 안에서는 새로고침해도 같은 추천이 나오고, '다른 추천'으로 바꿀 수 있어요.

// "11:00~22:00 (브레이크 15:00~17:00, 일 휴무)" 같은 영업시간 글을 읽어서 지금 문을 열었는지 판단
// 반환: true(영업 중) / false(영업 끝·휴무·브레이크) / null(영업시간 정보 없음)
function openNow(r, d = new Date()) {
  if (!r.hours) return null;
  const day = d.getDay();
  const mins = d.getHours() * 60 + d.getMinutes();
  const DAYS = "일월화수목금토";
  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const note = (r.hours.match(/\(([^)]*)\)/) || [])[1] || "";
  const off = note.match(/([일월화수목금토])\s*휴무/);
  if (off && DAYS.indexOf(off[1]) === day) return false;

  // "월~금 10:30~20:30 · 토 11:00~20:00" → 오늘 요일에 맞는 구간 고르기
  const main = r.hours.replace(/\([^)]*\)/g, "");
  let range = null;
  for (const part of main.split("·")) {
    const m = part.match(/(?:([일월화수목금토])(?:~([일월화수목금토]))?\s+)?(\d{1,2}:\d{2})?~(\d{1,2}:\d{2})/);
    if (!m) continue;
    if (m[1]) {
      const a = DAYS.indexOf(m[1]), b = m[2] ? DAYS.indexOf(m[2]) : a;
      if (day < a || day > b) continue;
    }
    range = [m[3] ? toMin(m[3]) : 11 * 60, toMin(m[4])];   // 여는 시간이 없으면 점심때부터로 봐요
    break;
  }
  if (!range) return main.match(/[일월화수목금토]/) ? false : null;   // 요일별 시간이 있는데 오늘은 없으면 휴무
  let [open, close] = range;
  if (close <= open) close += 24 * 60;   // 새벽까지 하는 가게 (16:30~01:00)
  const inRange = (t) => t >= open && t < close;
  if (!inRange(mins) && !inRange(mins + 24 * 60)) return false;
  const brk = note.match(/브레이크\s*(\d{1,2}:\d{2})~(\d{1,2}:\d{2})/);
  if (brk && mins >= toMin(brk[1]) && mins < toMin(brk[2])) return false;
  return true;
}

const SLOTS = [
  { id: "morning", from: 5 * 60, to: 10 * 60 + 30, title: "☀️ 아침·브런치 추천", sub: "1교시 전에 가볍게", cats: { 카페: 3, 분식: 3, 한식: 2, 디저트: 2 } },
  { id: "lunch", from: 10 * 60 + 30, to: 14 * 60 + 30, title: "🍱 오늘 점심 추천", sub: "공강 시간에 후딱", cats: { 한식: 3, 분식: 3, 중식: 3, 일식: 2, 아시안: 2, 양식: 2 }, cheap: true, near: true },
  { id: "snack", from: 14 * 60 + 30, to: 17 * 60, title: "☕ 오후 간식·카페 추천", sub: "졸릴 때 당 충전", cats: { 카페: 3, 디저트: 3, 분식: 2 } },
  { id: "dinner", from: 17 * 60, to: 21 * 60 + 30, title: "🌙 오늘 저녁 추천", sub: "수업 끝나고 든든하게", cats: { 고기: 3, 아시안: 2, 양식: 2, 일식: 2, 한식: 2, 중식: 2 } },
  { id: "night", from: 21 * 60 + 30, to: 29 * 60, title: "🌃 야식 추천", sub: "과제하다 출출할 때", cats: { 고기: 3, 분식: 3, 중식: 2, 한식: 1 }, late: true },
];
function slotNow(d = new Date()) {
  let m = d.getHours() * 60 + d.getMinutes();
  if (m < 5 * 60) m += 24 * 60;
  return SLOTS.find((s) => m >= s.from && m < s.to) || SLOTS[4];
}

// 날짜+시간대+몇 번째 추천인지로 정해지는 난수 (같은 시간대엔 같은 추천)
function seededRandom(seedText) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) { h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

let recRound = 0;
function recommend(round = 0) {
  const now = new Date();
  const slot = slotNow(now);
  const weekend = now.getDay() === 0 || now.getDay() === 6;
  const rand = seededRandom(`${now.toDateString()}|${slot.id}|${round}`);
  const scored = items.map((it, i) => {
    const r = it.data;
    const why = [];
    let score = (slot.cats[r.category] || 0) * 2;
    const open = openNow(r, now);
    if (open === false) return null;   // 지금 닫은 가게는 빼요
    if (open === true) { score += 3; why.push("🟢 지금 영업 중"); }
    else if (slot.late) score -= 4;    // 밤엔 영업시간을 아는 곳 위주로
    const walk = distanceInfo(ERICA, [r.lat, r.lng]).walk;
    if (!weekend && slot.near && walk <= 12) { score += 3; why.push(`🏫 정문에서 도보 ${walk}분`); }
    if (slot.cheap && r.price <= 9000) { score += 2; why.push(`💰 ${r.price.toLocaleString()}원`); }
    if (weekend && walk > 12) { score += 1; why.push("🚇 주말 나들이"); }
    if (favs.has(r.name)) { score += 3; why.push("⭐ 내 즐겨찾기"); }
    score += rand() * 5;   // 매번 같은 곳만 나오지 않게
    return { i, r, score, why };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
  // 종류가 겹치지 않게 3곳
  const picks = [];
  const used = new Set();
  for (const x of scored) {
    if (picks.length === 3) break;
    if (used.has(x.r.category)) continue;
    used.add(x.r.category);
    picks.push(x);
  }
  for (const x of scored) { if (picks.length === 3) break; if (!picks.includes(x)) picks.push(x); }
  return { slot, picks, weekend };
}

function renderRec() {
  const { slot, picks, weekend } = recommend(recRound);
  const box = $("rec");
  box.innerHTML = `
    <div class="rec-head">
      <div>
        <h2 id="recTitle">${slot.title}</h2>
        <small>${slot.sub}${weekend ? " · 주말엔 역 근처도 둘러봐요" : ""} · 지금 ${new Date().toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" })} 기준</small>
      </div>
      <button class="chip" id="recMore">🔄 다른 추천</button>
    </div>
    <div class="rec-list">
      ${picks.map(({ i, r, why }, k) => `
        <button class="rec-item" data-i="${i}">
          <span class="rec-rank">${k + 1}</span>
          <span class="rec-e">${emoji[r.category] || "🍽️"}</span>
          <span class="rec-body">
            <b>${r.name}</b>
            <span class="rec-menu">${r.menu} · <span class="price">${r.price.toLocaleString()}원</span></span>
            <span class="rec-why">${(why.length ? why : [`${nearestPlace(r).icon} ${nearestPlace(r).name} 도보 ${distanceInfo(nearestPlace(r).pos, [r.lat, r.lng]).walk}분`]).slice(0, 3).map((w) => `<i>${w}</i>`).join("")}</span>
          </span>
        </button>`).join("")}
    </div>`;
  box.querySelectorAll(".rec-item").forEach((b) => (b.onclick = () => {
    select(Number(b.dataset.i));
    $("map").scrollIntoView({ behavior: "smooth", block: "center" });
  }));
  $("recMore").onclick = () => { recRound++; renderRec(); };
}
renderRec();
// 페이지를 오래 켜 두면 시간대가 바뀌니 10분마다 다시 골라요
setInterval(() => { if (!document.hidden) renderRec(); }, 10 * 60 * 1000);
