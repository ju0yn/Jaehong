// ---------- 커뮤니티 데이터 ----------
// 게시판 목록, 체험 모드(서버 설정이 없을 때)의 예시 글과 브라우저 저장, 공통 도우미를 모아 둔 파일이에요.
// 실제 서버(Firebase) 저장은 community-cloud.js 가 맡아요.

const CM_KEY = "ericaCommunity";

// 게시판 목록 (id는 주소 #b/<id> 에 쓰여요)
const BOARDS = [
  { id: "free", name: "자유게시판", icon: "💬", desc: "무엇이든 편하게 이야기해요" },
  { id: "secret", name: "비밀게시판", icon: "🤫", desc: "모든 글과 댓글이 익명이에요", forceAnon: true },
  { id: "fresh", name: "새내기게시판", icon: "🌱", desc: "새내기의 궁금증을 선배들이 답해 줘요" },
  { id: "info", name: "정보게시판", icon: "📢", desc: "학교생활에 도움이 되는 정보" },
  { id: "class", name: "수업·시험게시판", icon: "📚", desc: "강의, 과제, 시험 이야기" },
  { id: "food", name: "맛집게시판", icon: "🍚", desc: "정문·한대앞역 맛집 이야기" },
  { id: "market", name: "장터게시판", icon: "🛒", desc: "교재·자취템 사고팔기" },
  { id: "club", name: "동아리·모임게시판", icon: "🎸", desc: "동아리 홍보, 스터디·모임 구하기" },
];
const boardOf = (id) => BOARDS.find((b) => b.id === id);

const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;

// 처음 들어왔을 때 보여 줄 예시 글 (sample: true 로 표시돼요)
function samplePosts(now) {
  const c = (who, body, ago, parent = null) => ({ id: Math.random().toString(36).slice(2, 9), who, body, at: now - ago, parent, anon: true });
  // 답글은 c(..., parent = "b")처럼 '누구의 댓글에 단 답글인지'로 적고, 여기서 실제 댓글 id로 바꿔요
  const p = (board, title, body, ago, likes, comments, who = "w") => {
    comments.forEach((cm, i) => {
      if (!cm.parent) return;
      const target = comments.slice(0, i).reverse().find((x) => x.who === cm.parent && !x.parent);
      cm.parent = target ? target.id : null;
    });
    return { id: Math.random().toString(36).slice(2, 9), board, title, body, at: now - ago, likes, who, anon: true, sample: true, comments };
  };
  return [
    p("secret", "팀플 무임승차 어떻게 말해야 할까요",
      "조원 한 명이 3주째 단톡에 답이 없어요.\n발표까지 2주 남았는데 그냥 우리끼리 하는 게 나을까요, 교수님께 말씀드리는 게 나을까요?",
      2 * HOUR, 18, [
        c("a", "우선 단톡에 역할이랑 마감일을 딱 정해서 공지하고, 그래도 안 하면 기여도 평가 때 솔직하게 쓰는 게 제일 깔끔해요", 100 * MIN),
        c("b", "저도 비슷한 경험… 중간에 회의록 남겨 두면 나중에 근거가 돼요", 90 * MIN),
        c("w", "회의록 좋네요 오늘부터 써야겠어요 감사합니다", 80 * MIN, "b"),
        c("c", "교수님께는 '도와 달라'보다 '이런 상황인데 어떻게 하면 좋을지' 상담하는 느낌으로 가면 좋아요", 40 * MIN),
      ]),
    p("free", "기말 끝나면 다들 뭐 할 거예요?",
      "저는 일단 3일 동안 잠만 잘 예정…\n그다음엔 운전면허 따려고요 ㅋㅋ", 5 * HOUR, 12, [
        c("a", "알바 구해야 함 ㅠㅠ", 4 * HOUR),
        c("b", "본가 가서 엄마 밥 먹기", 3 * HOUR),
        c("c", "토익 학원 등록했어요… 방학도 공부", 2 * HOUR),
        c("b", "헉 대단하다 화이팅", 2 * HOUR - 10 * MIN, "c"),
      ]),
    p("fresh", "새내기인데 수강신청 꿀팁 있을까요?",
      "26학번 새내기예요! 수강신청이 처음이라 너무 떨려요.\n미리 준비하면 좋은 거 알려 주세요 🙏", 1 * DAY, 9, [
        c("a", "장바구니에 미리 담아 두고, 1순위 과목부터 신청하세요. 시간표 메뉴에서 미리 짜 보면 겹치는 거 확인하기 편해요", 20 * HOUR),
        c("b", "서버 시간 확인하는 사이트 켜 두고 정각에 새로고침!", 19 * HOUR),
        c("c", "교양은 정원이 적은 것부터 잡는 게 좋아요", 10 * HOUR),
      ]),
    p("food", "정문 앞 쌀국수집 vs 솥밥집, 하나만 고른다면?",
      "점심 메뉴 고르다 30분 지남… 투표 부탁드려요", 7 * HOUR, 7, [
        c("a", "비 오는 날은 무조건 쌀국수", 6 * HOUR),
        c("b", "솥밥 누룽지 숭늉이 진리", 6 * HOUR - 20 * MIN),
      ]),
    p("class", "일반화학 중간고사 범위 어디까지인지 아시는 분",
      "지난주 수업을 못 들어서요ㅠ 공지 올라온 거 있나요?", 3 * HOUR, 2, [
        c("a", "LMS 공지사항에 올라와 있어요! 확인해 보세요", 2 * HOUR),
      ]),
    p("market", "[팝니다] 일반생물학 교재 (필기 거의 없음)",
      "한 학기 썼는데 상태 좋아요. 정문 앞에서 직거래 가능해요.\n가격은 댓글로 제안 주세요!", 2 * DAY, 1, []),
    p("club", "토익 스터디 같이 하실 분 (주 2회, 도서관)",
      "기말 끝나고 방학 동안 같이 하실 분 구해요.\n목표 점수 비슷하면 좋겠어요. 현재 2명 있어요!", 9 * HOUR, 4, [
        c("a", "저 관심 있어요! 몇 시쯤 하시나요?", 8 * HOUR),
        c("w", "저녁 7시쯤 생각하고 있어요~", 7 * HOUR, "a"),
      ]),
    p("info", "시험기간 도서관 자리 잡는 팁 공유해요",
      "1. 오전 일찍 갈수록 창가 자리 잡기 쉬워요\n2. 콘센트 있는 자리는 금방 차요\n3. 점심시간 직후에 자리가 잠깐 비는 경우가 많아요", 30 * HOUR, 15, [
        c("a", "오 3번 꿀팁이네요", 28 * HOUR),
        c("b", "스크랩해 갑니다", 20 * HOUR),
      ]),
    p("free", "오늘 날씨 미쳤다",
      "하늘 진짜 파랗네요 수업 끝나고 캠퍼스 산책해야지", 40 * MIN, 5, [
        c("a", "사진 찍기 딱 좋은 날이네요", 30 * MIN),
      ]),
  ];
}

// 저장 구조: { posts: [...], liked: [postId], scrapped: [postId], nick, seeded }
function loadCommunity() {
  try {
    const d = JSON.parse(localStorage.getItem(CM_KEY));
    if (d && Array.isArray(d.posts)) return d;
  } catch (e) { /* 처음이거나 깨진 데이터 */ }
  return { posts: samplePosts(Date.now()), liked: [], scrapped: [], nick: "" };
}
function saveCommunity(d) {
  try { localStorage.setItem(CM_KEY, JSON.stringify(d)); } catch (e) { /* 저장 공간이 없으면 무시 */ }
}

// "방금", "5분 전", "3시간 전", "12/01 14:30"
function timeAgo(at) {
  const diff = Date.now() - at;
  if (diff < MIN) return "방금";
  if (diff < HOUR) return `${Math.floor(diff / MIN)}분 전`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`;
  const d = new Date(at);
  const p2 = (n) => String(n).padStart(2, "0");
  return `${p2(d.getMonth() + 1)}/${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
