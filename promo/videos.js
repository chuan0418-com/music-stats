/* 9:16 宣傳短片。每支是一個 draw(t) 函式，畫面只由時間決定，才能逐格輸出。
   重要文字放在 y 230–1500，避開 Reels 的介面。歌曲資料全部來自網站的虛構範例。 */
(function () {
  const W = 1080, H = 1920, URL_TEXT = 'your-music-stats.pages.dev';
  const O = '#f36c21', INK = '#1b1512', WHITE = '#fff', SUN = '#ffd24a', NAVY = '#14284b', BLUE = '#17539b', SKY = '#8ecbe8', RED = '#c23a12', MUTE = '#665b54', CREAM = '#f3efec';
  const F = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const c = document.getElementById('c').getContext('2d');

  // ---------- 資料（和網站同樣的算法） ----------
  const plays = makeSample(), songs = [];
  for (const p of plays) {
    const i = +p.id.match(/\d+$/)[0];
    const s = songs[i] || (songs[i] = { i, n: p.p === 'S' ? p.n : p.n.replace(/^.*【|】.*$/g, ''), a: p.a.replace(' - Topic', ''), first: p.t, count: 0, on: p.p });
    s.count++; if (p.t <= s.first) { s.first = p.t; s.on = p.p; }
  }
  const all = songs.filter(Boolean), year = new Date().getFullYear();
  const pad = (n) => String(n).padStart(2, '0');
  const date = (t) => { const d = new Date(t); return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`; };
  const clock = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const PLATFORM = { S: 'Spotify', M: 'YouTube Music', Y: 'YouTube' };
  const thisYear = plays.filter((p) => new Date(p.t).getFullYear() === year);
  const top = [...all].map((s) => ({ s, k: thisYear.filter((p) => +p.id.match(/\d+$/)[0] === s.i).length })).sort((a, b) => b.k - a.k).slice(0, 3);
  const ride = [['清晨', 5, 11], ['午後', 11, 17], ['傍晚', 17, 22], ['深夜', 22, 29]]
    .map(([name, from, to]) => ({ name, avg: thisYear.filter((p) => { const h = new Date(p.t).getHours(); return (h >= from && h < to) || h + 24 < to; }).length / (to - from) }))
    .sort((a, b) => b.avg - a.avg)[0].name;
  const byName = (n) => all.find((s) => s.n === n);

  const art = [];
  const ready = Promise.all([document.fonts.load(`900 40px ${F}`, '初聽'), ...Array.from({ length: 24 }, (_, k) => {
    const img = new Image(); img.src = Art.url(Art.hash('初聽' + k)); art[k] = img; return img.decode();
  })]);

  // ---------- 基本繪圖 ----------
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
  const p = (t, from, dur = 0.5) => clamp((t - from) / dur);
  const bg = (color) => { c.fillStyle = color; c.fillRect(0, 0, W, H); };
  const box = (x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const dot = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  function text(s, x, y, size, { color = INK, weight = 900, align = 'center', max = 920, alpha = 1 } = {}) {
    c.save(); c.globalAlpha *= alpha; c.fillStyle = color; c.textAlign = align; c.font = `${weight} ${size}px ${F}`;
    const w = c.measureText(s).width; if (w > max) c.font = `${weight} ${(size * max) / w}px ${F}`;
    c.fillText(s, x, y); c.restore();
  }
  // 由下往上浮出
  function rise(t, from, s, x, y, size, opt = {}) { const k = ease(p(t, from)); if (k) text(s, x, y + (1 - k) * 46, size, { ...opt, alpha: k }); }
  function at(x, y, scale, rot, fn) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(scale, scale); fn(); c.restore(); }
  function cover(k, x, y, s, r = 18) { c.save(); c.beginPath(); c.roundRect(x, y, s, s, r); c.clip(); c.drawImage(art[k % art.length], x, y, s, s); c.restore(); }

  function ticket(s, cx, cy, notch, { dateAlpha = 1, stampK = 1 } = {}) {
    const x = cx - 430, y = cy - 390;
    box(x, y, 860, 780, 34, WHITE);
    text(`第一次聽到・${PLATFORM[s.on]}`, x + 64, y + 92, 36, { align: 'left', weight: 500, color: MUTE });
    cover(s.i, x + 64, y + 130, 190);
    text(s.n, x + 64, y + 410, 76, { align: 'left', max: 730 });
    text(s.a, x + 64, y + 474, 40, { align: 'left', weight: 500 });
    dot(x, y + 520, 34, notch); dot(x + 860, y + 520, 34, notch);
    c.save(); c.strokeStyle = '#cfc5be'; c.lineWidth = 4; c.setLineDash([16, 14]); c.beginPath(); c.moveTo(x + 60, y + 520); c.lineTo(x + 800, y + 520); c.stroke(); c.restore();
    text(date(s.first), x + 64, y + 650, 100, { align: 'left', color: RED, alpha: dateAlpha });
    text(clock(s.first), x + 64, y + 724, 44, { align: 'left', weight: 700, alpha: dateAlpha });
    if (stampK > 0) at(x + 690, y + 270, 2.2 - 1.2 * ease(stampK), -0.21, () => {
      c.globalAlpha = 0.9 * clamp(stampK * 2); c.strokeStyle = BLUE; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 118, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 102, 0, 7); c.stroke();
      text('初聽', 0, -18, 52, { color: BLUE }); text(date(s.first).slice(2), 0, 36, 36, { color: BLUE });
    });
  }

  // 海線列車，offset 是往右開的位移
  function train(y, offset) {
    box(0, y + 96, W, 90, 0, BLUE); box(0, y + 164, W, H - y - 164, 0, INK);
    for (let k = 0; k < 3; k++) {
      const x = ((offset + k * 270) % 1600) - 420;
      box(x, y + 58, 256, 92, 10, WHITE); box(x, y + 108, 256, 17, 0, BLUE);
      for (const d of [18, 74, 146, 202]) box(x + d, y + 72, 38, 28, 0, SUN);
      for (const d of [46, 78, 180, 212]) dot(x + d, y + 154, 11, INK);
    }
  }
  function mountains(y, color) { c.fillStyle = color; c.beginPath(); c.moveTo(0, H); for (const [x, h] of [[0, 60], [150, -20], [290, 50], [470, -60], [660, 55], [820, -5], [1080, 70]]) c.lineTo(x, y + h); c.lineTo(W, H); c.fill(); }

  // 每支片尾相同：名稱、一句話、網址
  function outro(t, from, color = O, paint = () => bg(color)) {
    const k = ease(p(t, from, 0.45)); if (!k) return;
    c.save(); c.translate(0, (1 - k) * H); paint();
    const ink = color === NAVY || color === INK ? WHITE : INK;
    text('初聽', 540, 650, 230, { color: ink });
    rise(t, from + 0.35, '找回每首歌', 540, 820, 70, { color: ink });
    rise(t, from + 0.45, '第一次響起的那一天', 540, 920, 70, { color: ink });
    const u = back(p(t, from + 0.75)); if (u) at(540, 1100, u, 0, () => { box(-440, -70, 880, 140, 24, WHITE); text(URL_TEXT, 0, 18, 52, { max: 820 }); });
    mountains(1600, color === O ? '#d94f17' : O); train(1640, 300 + (t - from) * 170);
    c.restore();
  }
  const note = (color = INK) => text('畫面為虛構的範例資料', 540, 1590, 28, { color, weight: 500, alpha: 0.7 });
  const head = (t, a, b, color = INK, y = 330) => { rise(t, 0.05, a, 540, y, 84, { color }); rise(t, 0.3, b, 540, y + 112, 84, { color }); };

  function wall(t) {
    bg(INK);
    for (let k = 0; k < 40; k++) {
      const col = k % 5, row = Math.floor(k / 5), s = back(p(t, 0.1 + ((k * 7) % 40) * 0.05, 0.4)); if (!s) continue;
      const y = ((row * 250 + t * (col % 2 ? -45 : 45)) % 2000 + 2000) % 2000 - 80;
      at(col * 216 + 108, y + 108, s, 0, () => cover((k % 24), -104, -104, 208, 14));
    }
  }
  function recap(t, ink = INK) {
    rise(t, 0.05, `你的 ${year}，`, 540, 330, 84, { color: ink }); rise(t, 0.35, '是什麼聲音？', 540, 442, 84, { color: ink });
    rise(t, 1.1, String(Math.round(thisYear.length * ease(p(t, 1.1, 1.8)))), 540, 720, 250, { color: ink });
    rise(t, 1.3, '次播放', 540, 810, 56, { color: ink });
    const k = back(p(t, 3, 0.6)); if (k) at(540, 940, k, 0, () => { box(-440, -75, 880, 150, 30, NAVY); text(`最常在${ride}聽歌`, 0, 24, 66, { color: SUN }); });
    top.forEach(({ s }, n) => {
      const q = ease(p(t, 4.3 + n * 0.5, 0.6)); if (!q) return;
      const y = 1055 + n * 150, x = 100 + (1 - q) * 1100;
      box(x, y, 880, 136, 22, WHITE); text(String(n + 1), x + 60, y + 90, 64, { color: RED }); cover(s.i, x + 115, y + 14, 108, 12);
      text(s.n, x + 250, y + 65, 46, { align: 'left', max: 600 }); text(s.a, x + 250, y + 112, 30, { align: 'left', weight: 500, color: MUTE, max: 600 });
    });
  }

  // ---------- 各支短片 ----------
  const list = [
    { slug: '車票', bpm: 84, key: 0, length: 12, draw(t) {
      const s = byName('海線慢車'); bg(O);
      head(t, '還記得，你和那首歌', '相遇的那天嗎？');
      const k = back(p(t, 1.2, 0.7));
      if (k) at(540, 1020 + (1 - k) * 1200, 1, -0.02 * k, () => ticket(s, 0, 0, O, { dateAlpha: p(t, 3.4, 0.8), stampK: p(t, 4.6, 0.35) }));
      rise(t, 5.6, `後來，你又聽了 ${s.count} 次`, 540, 1490 - 20, 50);
      note(); outro(t, 8.2);
    } },
    { slug: '海線列車', bpm: 96, key: 5, length: 13, draw(t) {
      bg(SKY); dot(860, 560, 110, SUN); mountains(1300, '#d94f17'); mountains(1400, '#a33414');
      head(t, '搭一班車', '回到歌剛響起的時候', INK, 270);
      [byName('末班車還沒來'), byName('夏の終点'), byName('台九線以東')].forEach((s, k) => {
        const from = 1.4 + k * 2.3, q = p(t, from, 2.3); if (!q || q >= 1 && k < 2) return;
        const x = 540 + (q < 0.2 ? (1 - ease(q / 0.2)) * 900 : q > 0.82 && k < 2 ? -ease((q - 0.82) / 0.18) * 900 : 0);
        box(x - 14, 1020, 28, 460, 0, INK); box(x - 400, 700, 800, 370, 30, WHITE); box(x - 400, 990, 800, 80, [0, 0, 30, 30], BLUE);
        text(date(s.first), x, 810, 92, { color: RED }); text(s.n, x, 910, 68, { max: 720 }); text(s.a, x, 965, 36, { weight: 500, max: 720 });
        text(`${new Date(s.first).getFullYear()} 年站`, x, 1045, 42, { color: WHITE });
      });
      train(1380, t * 330); note(WHITE); outro(t, 9);
    } },
    { slug: '深夜', bpm: 68, key: -3, length: 13, draw(t) {
      const s = byName('冰箱裡的月亮'), night = all.filter((x) => { const h = new Date(x.first).getHours(); return h >= 22 || h < 5; })[0] || s;
      bg(NAVY);
      for (let k = 0; k < 60; k++) dot((k * 397) % W, (k * 211) % 1100 + 40, 2 + (k % 3), `rgba(255,255,255,${0.35 + 0.35 * Math.sin(t * 2 + k)})`);
      c.save(); dot(930, 250, 80, SUN); dot(893, 227, 70, NAVY); c.restore();
      rise(t, 0.2, clock(night.first), 540, 420, 190, { color: SUN });
      rise(t, 1.2, '有些歌，是在睡不著的', 540, 560, 68, { color: WHITE });
      rise(t, 1.6, '夜裡遇見的', 540, 660, 68, { color: WHITE });
      const k = ease(p(t, 3, 0.9)); if (k) at(540, 1085 + (1 - k) * 80, 0.88, 0, () => { c.globalAlpha = k; ticket(night, 0, 0, NAVY, { stampK: p(t, 4.8, 0.35) }); });
      rise(t, 5.8, '那一晚的你，在想什麼？', 540, 1510, 52, { color: WHITE });
      note(WHITE); outro(t, 8.8, NAVY);
    } },
    { slug: '封面牆', bpm: 112, key: 2, length: 11, draw(t) {
      bg(INK);
      const zoom = ease(p(t, 4, 0.8)), pick = byName('紙飛機俱樂部') || byName('颱風假');
      wall(t);
      c.fillStyle = `rgba(27,21,18,${0.3 + 0.55 * zoom})`; c.fillRect(0, 0, W, H);
      if (zoom < 1) { c.save(); c.globalAlpha = 1 - zoom; box(60, 760, 960, 330, 30, O); head(t, '你聽過的每一首歌', '排成一面牆', INK, 890); c.restore(); }
      if (zoom) {
        at(540, 760, 0.3 + 0.7 * back(p(t, 4, 0.8)), 0, () => cover(pick.i, -320, -320, 640, 30));
        rise(t, 4.9, pick.n, 540, 1210, 80, { color: WHITE });
        rise(t, 5.4, `第一次聽到 ${date(pick.first)}`, 540, 1320, 62, { color: SUN });
        rise(t, 6.2, '點開任何一張，都有一個日期', 540, 1430, 46, { color: WHITE, weight: 700 });
      }
      box(300, 1550, 480, 56, 28, INK); note(WHITE); outro(t, 8);
    } },
    { slug: '往年今日', bpm: 90, key: 4, length: 12, draw(t) {
      bg(CREAM); box(0, 0, W, 190, 0, O);
      head(t, '往年的今天', '你第一次聽到什麼？', INK, 360);
      const picks = all.filter((s) => new Date(s.first).getFullYear() < year).sort((a, b) => b.first - a.first).filter((s, k, l) => l.findIndex((x) => new Date(x.first).getFullYear() === new Date(s.first).getFullYear()) === k).slice(0, 3).reverse();
      const page = (s) => {
        box(-400, -360, 800, 790, 30, WHITE); box(-400, -360, 800, 130, [30, 30, 0, 0], O);
        for (const x of [-250, 250]) box(x - 16, -400, 32, 90, 16, INK);
        text(`${new Date(s.first).getFullYear()}`, 0, -268, 76);
        cover(s.i, -170, -185, 340, 24); text(s.n, 0, 260, 70, { max: 720 }); text(s.a, 0, 335, 38, { weight: 500, max: 720 });
      };
      for (let k = picks.length - 1; k >= 0; k--) {
        const gone = k < picks.length - 1 ? ease(p(t, 3.2 + k * 1.9, 0.6)) : 0; if (gone >= 1) continue;
        const enter = ease(p(t, 0.9, 0.6));
        at(540 - gone * 900, 1010 + gone * 500 + (1 - enter) * 1100, 1, -gone * 0.6, () => page(picks[k]));
      }
      rise(t, 7.6, '打開就看得到，那年的今天', 540, 1490 - 20, 48);
      note(); outro(t, 9);
    } },
    { slug: '年度回顧', bpm: 118, key: 7, length: 12, draw(t) {
      bg(O);
      recap(t);
      note(); outro(t, 8.8, NAVY);
    } },
    { slug: '搜尋', bpm: 100, key: -1, length: 12, draw(t) {
      const s = byName('今天不想畢業'); bg(WHITE); box(0, 0, W, 180, 0, O); text('初聽', 80, 125, 70, { align: 'left' });
      rise(t, 0.1, '「這首歌，我是', 540, 400, 84); rise(t, 0.4, '什麼時候開始聽的？」', 540, 512, 84);
      const typed = [...s.n].slice(0, Math.floor(p(t, 1.8, 1.8) * [...s.n].length)).join('');
      box(90, 610, 900, 140, 30, CREAM); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
      text(typed || '搜尋歌名或歌手', 140, 702, 56, { align: 'left', color: typed ? INK : MUTE, weight: 700 });
      if (typed && t < 4 && Math.floor(t * 3) % 2 === 0) { c.font = `700 56px ${F}`; box(146 + c.measureText(typed).width, 648, 5, 66, 0, INK); }
      const k = back(p(t, 4.1, 0.7)); if (k) at(540, 1110, 0.85 * k, 0, () => { box(-442, -402, 884, 804, 44, O); ticket(s, 0, 0, O, { stampK: p(t, 5.3, 0.35) }); });
      rise(t, 6.4, '搜一下就知道了', 540, 1535, 54);
      note(); outro(t, 8.6);
    } },
    { slug: '三步驟', bpm: 104, key: 3, length: 13, draw(t) {
      bg(CREAM); head(t, '三步，找回', '你的聽歌回憶', INK, 320);
      [['向平台申請播放紀錄', 'Spotify・YouTube Music・Apple Music'], ['把檔案丟進網頁', 'ZIP 不用解壓縮'], ['看見第一次', '每首歌的日期、年度回顧、分享圖']].forEach(([a, b], k) => {
        const q = back(p(t, 1.3 + k * 1.7, 0.6)); if (!q) return;
        at(540, 660 + k * 280, q, 0, () => {
          box(-460, -115, 920, 230, 30, WHITE); box(-460, -115, 180, 230, [30, 0, 0, 30], [O, BLUE, RED][k]);
          text(String(k + 1), -370, 42, 120, { color: WHITE });
          text(a, -235, -8, 58, { align: 'left', max: 660 }); text(b, -235, 62, 34, { align: 'left', weight: 500, color: MUTE, max: 660 });
        });
      });
      rise(t, 6.8, '平台準備檔案要等幾天，', 540, 1420, 46, { weight: 700 }); rise(t, 7, '現在申請，回憶就在路上', 540, 1490, 46, { weight: 700 });
      outro(t, 9.4);
    } },
    { slug: '隱私', bpm: 78, key: -5, length: 11, draw(t) {
      bg(BLUE); head(t, '聽歌紀錄很私人', '所以它哪裡都不去', WHITE);
      box(110, 660, 860, 720, 40, WHITE); box(110, 660, 860, 110, [40, 40, 0, 0], CREAM);
      for (let k = 0; k < 3; k++) dot(165 + k * 52, 715, 15, [O, SUN, SKY][k]);
      text('你的瀏覽器', 540, 735, 38, { weight: 700, color: MUTE });
      const q = back(p(t, 1.6, 0.9)); if (q) at(540, 1000, q, 0, () => { box(-110, -140, 220, 280, 22, O); box(-70, -60, 140, 18, 9, WHITE); box(-70, -10, 140, 18, 9, WHITE); box(-70, 40, 90, 18, 9, WHITE); text('ZIP', 0, 115, 52, { color: WHITE }); });
      rise(t, 3, '檔案在這裡讀取與分析', 540, 1240, 56);
      rise(t, 3.5, '不會上傳到任何伺服器', 540, 1325, 56, { color: RED });
      rise(t, 5, '原始碼公開在 GitHub', 540, 1475, 46, { color: WHITE, weight: 700 });
      outro(t, 7.6);
    } },
    { slug: '猜猜看', bpm: 126, key: 1, length: 13, draw(t) {
      const s = top[0].s; bg(SUN);
      head(t, '你最常聽的那首歌，', '第一次聽是哪天？');
      cover(s.i, 290, 560, 500, 36); text(s.n, 540, 1170, 76); text(s.a, 540, 1235, 40, { weight: 500 });
      if (t >= 1.6 && t < 4.6) { const n = 3 - Math.floor(t - 1.6); at(540, 1400, 1.5 - 0.5 * ease((t - 1.6) % 1), 0, () => text(String(n), 0, 60, 170, { color: RED })); }
      const k = back(p(t, 4.6, 0.5)); if (k) at(540, 1370, k, -0.04, () => { box(-430, -90, 860, 180, 30, WHITE); text(date(s.first), 0, 40, 112, { color: RED }); });
      rise(t, 6.2, '你猜得到自己的嗎？', 540, 1545, 52);
      note();
      outro(t, 8.8);
    } },
    { slug: '年度回顧-封面牆', bpm: 118, key: 7, length: 12, draw(t) {
      const dim = () => { wall(t); c.fillStyle = 'rgba(27,21,18,0.74)'; c.fillRect(0, 0, W, H); };
      dim(); recap(t, WHITE);
      box(300, 1550, 480, 56, 28, INK); note(WHITE); outro(t, 8.8, INK, dim);
    } },
  ];

  self.Promo = { list, ready, draw(v, t) { c.save(); list[v].draw(t); c.restore(); return true; } };
})();
