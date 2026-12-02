// 🎧 백색소음 믹서
// 소리 파일 없이 브라우저가 직접 소리를 만들어요(Web Audio). 인터넷이 느려도 바로 나오고, 저작권 걱정도 없어요.
// 여러 소리를 동시에 켜서 섞을 수 있고, 켜 둔 조합과 볼륨은 이 브라우저에 기억해요.
(function () {
  const T = window.StudyTimer;
  const KEY = "erica-study-noise";
  const $ = (id) => document.getElementById(id);

  const SOUNDS = [
    { id: "rain", icon: "🌧️", name: "빗소리" },
    { id: "waves", icon: "🌊", name: "파도" },
    { id: "fire", icon: "🔥", name: "모닥불" },
    { id: "fan", icon: "🌀", name: "선풍기" },
    { id: "white", icon: "⚪", name: "화이트" },
    { id: "pink", icon: "🌸", name: "핑크" },
    { id: "brown", icon: "🟤", name: "브라운" },
  ];

  let saved = { vol: {}, on: [], master: 0.8, follow: false };
  try { saved = Object.assign(saved, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* 기본값 */ }
  const store = () => localStorage.setItem(KEY, JSON.stringify(saved));
  const volOf = (id) => (saved.vol[id] ?? 0.7);

  // ---------------- 소리 만들기 ----------------
  // 버퍼 끝과 처음을 겹쳐 섞어서(크로스페이드) 반복 재생할 때 '틱' 소리가 나지 않게 해요.
  const SECONDS = 16;
  // 소리마다 크기가 들쭉날쭉하지 않게 평균 크기(RMS)를 맞추고, 너무 튀는 소리는 눌러 줘요
  const TARGET_RMS = 0.2;
  function makeBuffer(ctx, fill) {
    const rate = ctx.sampleRate;
    const n = SECONDS * rate;
    const fade = Math.floor(rate * 0.5);
    const buf = ctx.createBuffer(2, n, rate);
    for (let ch = 0; ch < 2; ch++) {
      const raw = new Float32Array(n + fade);
      fill(raw, rate, ch);
      const out = buf.getChannelData(ch);
      for (let i = 0; i < n; i++) out[i] = raw[i];
      for (let i = 0; i < fade; i++) {
        const w = i / fade;
        out[i] = raw[i] * w + raw[n + i] * (1 - w);
      }
      let sum = 0;
      for (let i = 0; i < n; i++) sum += out[i] * out[i];
      const k = TARGET_RMS / Math.max(1e-6, Math.sqrt(sum / n));
      for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * k * 1.1) / 1.1;   // 부드럽게 눌러서 찢어지는 소리 방지
    }
    return buf;
  }
  const rnd = () => Math.random() * 2 - 1;
  function pinkInto(a, gain = 1) {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < a.length; i++) {
      const w = rnd();
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      a[i] += (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11 * gain;
      b6 = w * 0.115926;
    }
  }
  function brownInto(a, gain = 1) {
    let last = 0;
    for (let i = 0; i < a.length; i++) {
      last = (last + 0.02 * rnd()) / 1.02;
      a[i] += last * 3.5 * gain;
    }
  }
  // 한 단계 저역 통과(소리를 둥글게)
  function lowpass(a, rate, hz) {
    const k = 1 - Math.exp((-2 * Math.PI * hz) / rate);
    let y = 0;
    for (let i = 0; i < a.length; i++) { y += k * (a[i] - y); a[i] = y; }
  }
  function highpass(a, rate, hz) {
    const k = 1 - Math.exp((-2 * Math.PI * hz) / rate);
    let y = 0;
    for (let i = 0; i < a.length; i++) { y += k * (a[i] - y); a[i] = a[i] - y; }
  }
  // 짧게 '톡' 하고 사라지는 소리(빗방울, 장작 튀는 소리)
  function clicks(a, rate, perSec, decayMs, amp, tone) {
    const count = Math.floor((a.length / rate) * perSec);
    const len = Math.floor((rate * decayMs * 6) / 1000);
    for (let c = 0; c < count; c++) {
      const start = Math.floor(Math.random() * (a.length - len));
      const g = amp * (0.25 + Math.random() * 0.75) * (Math.random() < 0.08 ? 2.2 : 1);
      const tau = (rate * decayMs * (0.6 + Math.random() * 0.8)) / 1000;
      let y = 0;
      const k = tone;
      for (let i = 0; i < len; i++) {
        y += k * (rnd() - y);
        a[start + i] += y * g * Math.exp(-i / tau);
      }
    }
  }

  const MAKERS = {
    white: (a) => { for (let i = 0; i < a.length; i++) a[i] = rnd() * 0.25; },
    pink: (a) => pinkInto(a, 1.6),
    brown: (a) => brownInto(a, 1),
    rain: (a, rate) => {
      pinkInto(a, 1.1);
      highpass(a, rate, 400);
      lowpass(a, rate, 6000);
      clicks(a, rate, 45, 2.5, 0.35, 0.6);
    },
    waves: (a, rate) => {
      const tmp = new Float32Array(a.length);
      brownInto(tmp, 1.2);
      const foam = new Float32Array(a.length);
      pinkInto(foam, 1);
      lowpass(foam, rate, 2500);
      const period = 8 * rate;   // 8초마다 한 번 밀려오는 파도 (16초 버퍼에 딱 2번)
      for (let i = 0; i < a.length; i++) {
        const ph = (i % period) / period;
        const swell = Math.pow(Math.sin(Math.PI * ph), 3);
        a[i] = tmp[i] * (0.25 + 0.75 * swell) + foam[i] * 0.45 * swell * swell;
      }
    },
    fire: (a, rate) => {
      brownInto(a, 0.7);
      lowpass(a, rate, 500);
      clicks(a, rate, 7, 0.8, 0.5, 0.9);
      clicks(a, rate, 1.2, 4, 0.35, 0.3);
    },
    fan: (a, rate) => {
      pinkInto(a, 1.3);
      lowpass(a, rate, 900);
      lowpass(a, rate, 1400);
      const wob = 0.4 * rate;
      for (let i = 0; i < a.length; i++) a[i] *= 1 + 0.06 * Math.sin((2 * Math.PI * i) / (wob * 10));
    },
  };

  // ---------------- 재생 ----------------
  let master = null;
  const buffers = {};
  const playing = {};   // id -> { src, gain }

  function ctx() { return T.audio(); }

  // 아이폰 무음 스위치 대책 (iOS 16 이하): 소리 없는 <audio>를 같이 틀어 두면
  // 휴대폰이 '미디어 재생 중'으로 바뀌어서 Web Audio 소리도 무음 모드에서 들려요.
  let keepAlive = null;
  function silentWav() {
    const rate = 8000, n = rate;   // 1초짜리 무음
    const buf = new ArrayBuffer(44 + n);
    const v = new DataView(buf);
    const str = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    str(0, "RIFF"); v.setUint32(4, 36 + n, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  }
  function keepAudioAwake(on) {
    if (on) {
      if (!keepAlive) {
        keepAlive = new Audio(silentWav());
        keepAlive.loop = true;
        keepAlive.setAttribute("playsinline", "");
      }
      keepAlive.play().catch(() => {});
    } else if (keepAlive) keepAlive.pause();
  }
  // 소리가 정말 나는 상태인지 확인하고, 막혀 있으면 이유를 알려 줘요
  function checkAudible() {
    setTimeout(() => {
      const c = ctx();
      if (!anyPlaying()) return;
      if (!c || c.state !== "running") {
        T.toast("🔇 브라우저가 소리를 막고 있어요. 화면을 한 번 더 누르거나 휴대폰 볼륨·무음 모드를 확인해 주세요");
        $("noiseNow").textContent = "🔇 소리 막힘 — 다시 눌러 주세요";
      }
    }, 700);
  }
  function masterNode() {
    const c = ctx();
    if (!c) return null;
    if (!master) {
      master = c.createGain();
      master.gain.value = saved.master;
      master.connect(c.destination);
    }
    return master;
  }
  function start(id) {
    const c = ctx();
    const m = masterNode();
    if (!c || !m || playing[id]) return;
    if (!buffers[id]) buffers[id] = makeBuffer(c, (arr, rate) => MAKERS[id](arr, rate));
    const src = c.createBufferSource();
    src.buffer = buffers[id];
    src.loop = true;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(volOf(id), c.currentTime + 0.6);
    src.connect(gain).connect(m);
    // 같은 버퍼를 여러 개 켜도 겹치는 무늬가 들리지 않게 시작 위치를 무작위로
    src.start(0, Math.random() * SECONDS);
    playing[id] = { src, gain };
  }
  function stop(id) {
    const p = playing[id];
    if (!p) return;
    const c = ctx();
    p.gain.gain.cancelScheduledValues(c.currentTime);
    p.gain.gain.setValueAtTime(p.gain.gain.value, c.currentTime);
    p.gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.4);
    p.src.stop(c.currentTime + 0.45);
    delete playing[id];
  }
  const anyPlaying = () => Object.keys(playing).length > 0;

  // ---------------- 화면 ----------------
  const grid = $("noiseGrid");
  grid.innerHTML = SOUNDS.map((s) => `
    <div class="noise" data-id="${s.id}">
      <button class="noise-btn" aria-pressed="false"><span class="ni">${s.icon}</span><span>${s.name}</span></button>
      <input type="range" min="0" max="1" step="0.01" value="${volOf(s.id)}" aria-label="${s.name} 볼륨">
    </div>`).join("");

  function renderState() {
    keepAudioAwake(anyPlaying());
    grid.querySelectorAll(".noise").forEach((el) => {
      const on = !!playing[el.dataset.id];
      el.classList.toggle("on", on);
      el.querySelector(".noise-btn").setAttribute("aria-pressed", on);
    });
    const n = Object.keys(playing).length;
    $("noiseNow").textContent = n ? `🔊 ${n}개 재생 중` : "";
    $("noisePlay").textContent = n ? "⏸️ 모두 끄기" : (saved.on.length ? "▶ 지난 조합 다시 듣기" : "▶ 빗소리로 시작");
  }

  grid.querySelectorAll(".noise").forEach((el) => {
    const id = el.dataset.id;
    el.querySelector(".noise-btn").onclick = () => {
      if (playing[id]) stop(id); else start(id);
      saved.on = Object.keys(playing);
      store();
      renderState();
      checkAudible();
    };
    el.querySelector("input").oninput = (e) => {
      saved.vol[id] = Number(e.target.value);
      store();
      const p = playing[id];
      if (p) p.gain.gain.setTargetAtTime(saved.vol[id], ctx().currentTime, 0.05);
    };
  });

  function resumeMix() {
    const list = saved.on.length ? saved.on : ["rain"];
    list.forEach((id) => MAKERS[id] && start(id));
    saved.on = Object.keys(playing);
    store();
    renderState();
    checkAudible();
  }
  // 모두 끄기 (켜 두었던 조합은 기억해서 다음에 그대로 다시 켤 수 있어요)
  function stopAll() {
    Object.keys(playing).forEach(stop);
    renderState();
  }
  $("noisePlay").onclick = () => (anyPlaying() ? stopAll() : resumeMix());

  const masterInput = $("noiseMaster");
  masterInput.value = saved.master;
  masterInput.oninput = () => {
    saved.master = Number(masterInput.value);
    store();
    if (master) master.gain.setTargetAtTime(saved.master, ctx().currentTime, 0.05);
  };

  // 타이머와 같이 켜고 끄기
  const follow = $("noiseFollow");
  follow.checked = !!saved.follow;
  follow.onchange = () => { saved.follow = follow.checked; store(); };
  document.addEventListener("studytimer", (e) => {
    if (!saved.follow) return;
    if (e.detail.type === "start" && !anyPlaying()) resumeMix();
    if ((e.detail.type === "pause" || e.detail.type === "stop") && anyPlaying()) stopAll();
  });

  // 다른 앱에 다녀오거나 전화가 끝나면 멈춘 소리를 다시 깨워요
  document.addEventListener("visibilitychange", () => { if (!document.hidden && anyPlaying()) { ctx(); keepAudioAwake(true); } });

  renderState();
})();
