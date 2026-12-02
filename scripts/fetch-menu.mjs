// HY-SQUARE(한양대 ERICA 복지포털) 식당별 '주간메뉴' 표를 읽어 data/menu-week.json 으로 저장합니다.
// 이번 주와 다음 주를 함께 저장해 '내일', '금요일', '다음 주 월요일' 같은 질문에도 답할 수 있게 합니다.
// 사용법: node scripts/fetch-menu.mjs [저장할 경로]
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const BASE = "https://life.hanyang.ac.kr/theme/pages/facilities/detail.php";
export const FACILITIES = [
  { id: 1, place: "학생식당", location: "학생복지관 2층", hours: "조식 08:30~09:40(학기중) / 중식 11:30~13:30" },
  { id: 2, place: "교직원식당", location: "학생복지관 3층", hours: "중식 11:30~13:30(평일)" },
  { id: 3, place: "창업보육센터식당", location: "창업보육센터 지하1층", hours: "중식 11:30~13:30 / 석식 17:00~19:00(18:30 배식 마감)" },
  { id: 4, place: "창의인재원식당", location: "창의관 1층", hours: "조식 07:40~09:00 / 중식 11:30~13:20 / 석식 17:10~18:40" }
];

const decode = (s) => String(s || "")
  .replace(/<[^>]*>/g, "")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ")
  .replace(/\s+/g, " ").trim();
const pick = (html, cls) => {
  const m = html.match(new RegExp(`<div class="${cls}">([\\s\\S]*?)</div>`));
  return m ? decode(m[1]) : "";
};
const pad = (n) => String(n).padStart(2, "0");

// 주간메뉴 표 하나를 [{date, meal, name, sides, price}] 로 바꿈 (브라우저·Node 공용, 외부 라이브러리 없음)
export function parseWeekly(html) {
  const range = decode((html.match(/week-range-text[^"]*"[^>]*>([\s\S]*?)</) || [])[1]);
  const startYear = Number((range.match(/(20\d\d)\./) || html.match(/(20\d\d)\.\d\d\.\d\d/) || [])[1]);
  const table = (html.match(/<table class="weekly-table[\s\S]*?<\/table>/) || [""])[0];
  if (!table || !startYear) throw new Error("주간메뉴 표를 찾지 못했어요.");

  // 머리글의 MM.DD → YYYY-MM-DD (12월→1월로 넘어가는 주 처리)
  const mmdd = [...table.matchAll(/class="th-day-date">\s*(\d{1,2})\.(\d{1,2})\s*</g)].map((m) => [Number(m[1]), Number(m[2])]);
  let year = startYear;
  const dates = mmdd.map(([mo, d], i) => {
    if (i > 0 && mo < mmdd[i - 1][0]) year += 1;
    return `${year}-${pad(mo)}-${pad(d)}`;
  });

  const items = [];
  const body = (table.match(/<tbody>([\s\S]*?)<\/tbody>/) || [])[1] || "";
  for (const row of body.split(/<tr[\s>]/).slice(1)) {
    const meal = decode((row.match(/class="meal-badge[^"]*">([\s\S]*?)</) || [])[1]);
    const cells = [...row.matchAll(/<td class="td-menu-cell[^"]*">([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    cells.forEach((cell, i) => {
      if (!dates[i]) return;
      for (const block of cell.split('<div class="weekly-text-item">').slice(1)) {
        const name = pick(block, "weekly-item-name");
        if (!name) continue;
        const price = Number(pick(block, "weekly-item-price").replace(/[^\d]/g, "")) || null;
        items.push({ date: dates[i], meal, name, sides: pick(block, "weekly-item-desc"), price });
      }
    });
  }
  return { dates, items };
}

function kstDate(offsetDays = 0) {
  const d = new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3);
  return d.toISOString().slice(0, 10);
}

async function fetchWeek(facility, date) {
  const url = `${BASE}?id=${facility.id}&date=${date}&view=weekly`;
  const res = await fetch(url, { headers: { "User-Agent": "ERICA-LIFE-menu-bot (+https://ju0yn.github.io/Test-Jaehong/)" } });
  if (!res.ok) throw new Error(`${facility.place} 주간메뉴 응답 오류: ${res.status}`);
  return parseWeekly(await res.text());
}

export async function buildMenuFile() {
  const days = {};
  const covered = new Set();
  for (const facility of FACILITIES) {
    for (const date of [kstDate(0), kstDate(7)]) { // 이번 주, 다음 주
      const week = await fetchWeek(facility, date);
      week.dates.forEach((d) => covered.add(d));
      for (const item of week.items) {
        (days[item.date] ||= []).push({ place: facility.place, location: facility.location, ...item });
      }
    }
  }
  const order = ["조식", "중식", "석식"];
  for (const list of Object.values(days)) {
    list.forEach((item) => delete item.date);
    list.sort((a, b) => order.indexOf(a.meal) - order.indexOf(b.meal));
  }
  const sorted = [...covered].sort();
  return {
    source: "HY-SQUARE life.hanyang.ac.kr (식당별 주간메뉴)",
    fetchedAt: new Date().toISOString(),
    from: sorted[0] || null,
    to: sorted[sorted.length - 1] || null,
    places: Object.fromEntries(FACILITIES.map((f) => [f.place, { location: f.location, hours: f.hours }])),
    days: Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b)))
  };
}

async function main() {
  const out = process.argv[2] || "data/menu-week.json";
  const next = await buildMenuFile();
  if (!Object.keys(next.days).length) {
    console.log("등록된 식단이 없어요. 파일을 그대로 둡니다.");
    return;
  }
  try { // 메뉴가 같으면 저장하지 않아 불필요한 커밋을 막음
    const prev = JSON.parse(await readFile(out, "utf8"));
    if (prev.from === next.from && JSON.stringify(prev.days) === JSON.stringify(next.days)) {
      console.log("식단이 바뀌지 않았어요.");
      return;
    }
  } catch (_) { /* 처음 실행 */ }
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(next, null, 1) + "\n");
  console.log(`${next.from} ~ ${next.to} 식단을 저장했어요.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => { console.error(error); process.exit(1); });
}
