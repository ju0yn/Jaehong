// HY-SQUARE(한양대 ERICA 복지포털) 첫 화면에 들어 있는 오늘 식단(dbMenus)을 읽어
// data/menu-today.json 으로 저장합니다. GitHub Actions(.github/workflows/menu.yml)에서 실행됩니다.
// 사용법: node scripts/fetch-menu.mjs [저장할 경로]
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const SOURCE = "https://life.hanyang.ac.kr/theme/pages/home.php";
const OUT = process.argv[2] || "data/menu-today.json";
const MEALS = { breakfast: "조식", lunch: "중식", dinner: "석식" };

// "const dbMenus = [ ... ];" 에서 배열 부분만 문자열 따옴표를 고려해 잘라냄
function extractArray(html, name) {
  const marker = `const ${name} = `;
  const start = html.indexOf(marker);
  if (start < 0) throw new Error(`${name}을(를) 페이지에서 찾지 못했어요.`);
  let i = start + marker.length;
  if (html[i] !== "[") throw new Error(`${name}이(가) 배열이 아니에요.`);
  let depth = 0, inString = false, escaped = false;
  for (let j = i; j < html.length; j++) {
    const ch = html[j];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "[" || ch === "{") depth++;
    else if (ch === "]" || ch === "}") {
      depth--;
      if (depth === 0) return JSON.parse(html.slice(i, j + 1));
    }
  }
  throw new Error(`${name} 배열이 끝나지 않았어요.`);
}

const clean = (value) => String(value || "").replace(/\r/g, "").trim();

export function toMenuFile(html, fetchedAt = new Date()) {
  const raw = extractArray(html, "dbMenus");
  const items = raw
    .filter((m) => m && m.type === "menu" && m.name)
    .map((m) => ({
      date: clean(m.target_date),
      place: clean(m.facility_name),
      location: clean(m.location),
      meal: MEALS[m.meal_type] || clean(m.meal_type),
      name: clean(m.name),
      sides: clean(m.description),
      price: Number(m.price) || null,
      soldOut: Number(m.is_sold_out) === 1,
      hours: clean(m.operating_time).replace(/\s*\n\s*/g, " / ").replace(/\s{2,}/g, " ")
    }))
    .sort((a, b) => ["조식", "중식", "석식"].indexOf(a.meal) - ["조식", "중식", "석식"].indexOf(b.meal));
  const dates = [...new Set(items.map((m) => m.date).filter(Boolean))].sort();
  return { source: SOURCE, fetchedAt: fetchedAt.toISOString(), date: dates[dates.length - 1] || null, items };
}

async function main() {
  const res = await fetch(SOURCE, { headers: { "User-Agent": "ERICA-LIFE-menu-bot (+https://ju0yn.github.io/Test-Jaehong/)" } });
  if (!res.ok) throw new Error(`식단 페이지 응답 오류: ${res.status}`);
  const next = toMenuFile(await res.text());
  if (!next.items.length) {
    console.log("오늘 등록된 식단이 없어요. 파일을 그대로 둡니다.");
    return;
  }
  // 메뉴 내용이 같으면 저장하지 않아 불필요한 커밋을 막음
  try {
    const prev = JSON.parse(await readFile(OUT, "utf8"));
    if (prev.date === next.date && JSON.stringify(prev.items) === JSON.stringify(next.items)) {
      console.log("식단이 바뀌지 않았어요.");
      return;
    }
  } catch (_) { /* 처음 실행 */ }
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(next, null, 2) + "\n");
  console.log(`${next.date} 식단 ${next.items.length}개를 저장했어요.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => { console.error(error); process.exit(1); });
}
