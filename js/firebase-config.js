// ---------- Firebase 설정 ----------
// 비어 있으면(null) 커뮤니티 글이 각자 브라우저에만 저장돼요.
// Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)에 나오는 firebaseConfig 값을 아래처럼 넣으면
// 모든 방문자가 같은 글을 보게 돼요. (이 값들은 원래 웹페이지에 공개되는 값이라 올려도 괜찮아요.
// 실제 보안은 firestore.rules 의 보안 규칙이 지켜요.)
//
// window.FIREBASE_CONFIG = {
//   apiKey: "...",
//   authDomain: "....firebaseapp.com",
//   projectId: "...",
//   storageBucket: "...",
//   messagingSenderId: "...",
//   appId: "...",
// };
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDkVbB4REnUUajB7kfavSQR_JyDroA4ABM",
  authDomain: "erica-life.firebaseapp.com",
  projectId: "erica-life",
  storageBucket: "erica-life.firebasestorage.app",
  messagingSenderId: "105753426575",
  appId: "1:105753426575:web:416396f08bcc7c29e7cefa",
};

// App Check(선택): erica-life 프로젝트에서 만든 Fraud Defense(구 reCAPTCHA Enterprise) 사이트 키를 넣으면 켜집니다.
// 비워 두면 App Check 없이 동작하므로, 콘솔 App Check에서 Firebase AI Logic 적용(Enforce)을 꺼 두어야 합니다.
window.ERICA_APPCHECK_SITE_KEY = "";
