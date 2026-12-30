/* 畫面。所有來自檔案的文字都用 textContent 放進頁面。 */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); return e; };
  const int = (n) => n.toLocaleString('en-US'), sum = (a) => a.reduce((x, y) => x + y, 0), two = (n) => String(n).padStart(2, '0');
  const PLAT = { S: 'Spotify', M: 'YouTube Music', Y: 'YouTube', A: 'Apple Music' }, NAMES = ['Spotify', 'YouTube Music', 'YouTube', 'Apple Music'], CLASSES = ['', 'm', 'y', 'a'];
  const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`; };
  const hm = (t) => { const d = new Date(t); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
  const week = (t) => '星期' + '日一二三四五六'[new Date(t).getDay()];
  const part = (h) => (h < 5 ? '凌晨' : h < 11 ? '早上' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上');
  const days = (t) => { const a = new Date(t), b = new Date(); return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); };
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* 無痕模式 */ } } };

  const inApp = Core.inApp(navigator.userAgent);
  let data = null, sample = false, shown = 50, year = null, current = null, busy = false;

  // ---------- 背景處理；直接雙擊開啟 index.html 時退回主執行緒 ----------
  let send;
  (function start() {
    const fallback = () => new Promise((ok, no) => { const s = el('script'); s.src = 'engine.js'; s.onload = () => { const h = Engine.create(onMessage); let q = Promise.resolve(); ok((m) => { q = q.then(() => h(m)); }); }; s.onerror = no; document.head.append(s); });
    if (location.protocol === 'file:' || !window.Worker) { const p = fallback(); send = (m) => p.then((f) => f(m)); return; }
    const w = new Worker('worker.js');
    w.onmessage = (e) => onMessage(e.data);
    w.onerror = () => { busy = false; say('處理時發生錯誤，請重新整理後再試一次'); };
    send = (m) => w.postMessage(m);
  })();

  const KEEP_ASK = '儲存在此裝置，下次免重新匯入（共用電腦請勿勾選）';
  function say(t) { $('#status').textContent = t; $('#status2').textContent = t; }

  function onMessage(m) {
    if (m.type === 'progress') return say(m.text + '…');
    if (m.type === 'error') { busy = false; if (m.op === 'save') { store.set('keep', null); $('#keep').checked = $('#keep-top').checked = false; $('#keep-ask').hidden = false; $('#keep-ask-text').textContent = '儲存空間不足，資料未儲存'; } return say(m.op === 'save' ? '儲存空間不足，資料未儲存' : m.op === 'load' ? '' : '處理時發生錯誤：' + m.text); }
    if (m.type === 'saved') { $('#keep-ask-text').textContent = '已儲存在此裝置'; return say('資料已儲存在此裝置'); }
    if (m.type === 'forgot') return say('已刪除此裝置上儲存的資料');
    if (m.type === 'cleared') { data = null; sample = false; $('#report').replaceChildren(); draw(); location.hash = '#home'; return say('資料已清除'); }
    if (m.type !== 'result') return;
    busy = false;
    data = m.data; sample = !!m.sample; Covers.set(!sample); shown = 50; year = null; say('');
    const bad = (m.report || []).filter((r) => r.error);
    $('#report').replaceChildren(...(m.report || []).map((r) => el('li', '', r.error ? `${r.file}：${r.error}` : `${r.file}：已讀取 ${int(r.n)} 筆`)));
    draw();
    if (!data || !data.songs.length) return route(), say(bad.length ? '未讀取到播放紀錄' : m.report ? '檔案中沒有音樂播放紀錄' : '');
    if (m.report && $('#keep').checked) send({ type: 'save' });
    if (bad.length) say(`有 ${bad.length} 個檔案無法讀取：${bad.map((r) => r.file + '，' + r.error).join('；')}`);
    if (!m.restored || !location.hash || location.hash === '#home') location.hash = '#songs';
    route();
  }

  function add(files) {
    files = [...files]; if (!files.length || busy) return;
    busy = true; say('讀取檔案中…'); $('#report').replaceChildren();
    send({ type: 'add', files, replace: sample, keep: $('#keep').checked });
  }

  // ---------- 車票 ----------
  // 沒有封面（含範例資料，不連線）就用佔位圖
  const art = async (s) => (!sample && (await Covers.bitmap(s))) || Covers.placeholder(s);
  function info(s) {
    const n = sum(s.n), h = new Date(s.first).getHours(), d = days(s.first);
    return { title: s.title, artist: s.artist || '未知歌手', on: PLAT[s.on], date: ymd(s.first), time: `${week(s.first)}　${part(h)} ${s.on === 'A' ? `${h} 點` : hm(s.first)}`, count: n > 1 ? `共播放 ${int(n)} 次` : '共播放 1 次', days: d ? `${int(d)} 天前` : '今天' };
  }
  function ticket(box, i, s) {
    const stamp = el('span', 'stamp', el('b', '', '初聽'), el('span', '', i.date.slice(2)), el('small', '', i.on.replace('YouTube Music', 'YT Music'))); stamp.setAttribute('aria-hidden', 'true');
    const code = el('span', 'code'); code.setAttribute('aria-hidden', 'true');
    box.replaceChildren(el('p', 'k', `第一次聽到・${i.on}`), ...(s ? [Covers.tile(s, 'lg')] : []), el('p', 't', i.title), el('p', 'a', i.artist), el('p', 'd', i.date, stamp), el('p', 'h', i.time), el('p', 'f', el('span', '', i.count), el('span', '', i.days)), code);
  }
  function note(s) {
    const out = [];
    if (s.basic) out.push('目前僅有過去一年的 Spotify 資料。匯入長期串流播放記錄後，可查詢更早的紀錄。');
    const from = Math.min(...Object.values(data.sources).map((x) => x.from));
    if (!s.basic && s.first - from < 45 * 864e5) out.push(`匯入的紀錄始於 ${ymd(from)}，實際第一次聽到的時間可能更早。`);
    return out.join('');
  }
  // 範例歌曲是虛構的，不嵌播放器
  const YOUTUBE = 'https://www.youtube-nocookie.com';
  let spare = null; // 目前的 YouTube 播放器播不了時要換上的 Spotify
  function frameFor(s, found) {
    const frame = el('iframe'); frame.title = `播放 ${s.title}`; frame.height = found.height;
    frame.allow = 'autoplay; encrypted-media'; frame.referrerPolicy = 'strict-origin-when-cross-origin'; frame.src = found.src;
    return frame;
  }
  // Spotify 有些歌下架或不開放嵌入播放，播放器不會通知我們，所以一律附上別條路
  function spotifyNodes(s, found) {
    const link = el('a', 'search', '無法播放？到 YouTube 搜尋'); link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${s.artist} ${s.title}`.trim());
    return [frameFor(s, found), link];
  }
  function player(s) {
    const found = sample ? null : Core.embed(s.cover, $('#autoplay').checked), box = $('#dlg-player');
    $('#autoplay-row').hidden = !(found && found.canAutoplay); // Spotify 的播放器只能手動按
    spare = null; box.style.minHeight = '';
    if (!found) return box.replaceChildren();
    const nodes = found.canAutoplay ? [frameFor(s, found)] : spotifyNodes(s, found), frame = nodes[0];
    box.replaceChildren(...nodes);
    if (!found.fallback) return;
    spare = { frame, swap: () => { box.style.minHeight = `${found.height}px`; box.replaceChildren(...spotifyNodes(s, found.fallback)); } };
    // 先打招呼，播放器之後才會把錯誤傳回來
    frame.addEventListener('load', () => { for (const m of [{ event: 'listening', id: 1 }, { event: 'command', func: 'addEventListener', args: ['onError'] }]) frame.contentWindow.postMessage(JSON.stringify(m), YOUTUBE); });
  }
  addEventListener('message', (e) => {
    if (!spare || e.origin !== YOUTUBE || e.source !== spare.frame.contentWindow) return;
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m && m.event === 'onError') { const { swap } = spare; spare = null; swap(); }
  });
  function open(s) {
    current = { kind: 'song', s };
    ticket($('#dlg-ticket'), info(s), s); $('#dlg-note').textContent = note(s); $('#share-status').textContent = '';
    const ys = Object.entries(s.y), top = Math.max(...ys.map(([, n]) => sum(n)));
    const chart = el('div', 'yr', ...ys.map(([y, n]) => el('div', '', el('span', '', y), el('span', 'track', ...n.map((v, i) => { const b = el('i', CLASSES[i]); b.style.width = (v / top) * 100 + '%'; return b; })), el('span', '', `${int(sum(n))} 次`))));
    $('#dlg-years').replaceChildren(el('h3', '', '各年播放次數'), chart);
    $('#dlg-facts').replaceChildren(...s.n.map((n, i) => n && el('span', '', el('i', CLASSES[i]), `${NAMES[i]} ${int(n)} 次`)).filter(Boolean), ...(s.ms ? [el('span', '', `聆聽 ${span(s.ms)}${s.n[1] || s.n[2] ? '（不含 YouTube）' : ''}`)] : []), el('span', '', `最近播放 ${ymd(s.last)}`));
    player(s);
    $('#dlg').showModal(); $('#dlg').scrollTop = 0;
  }

  // ---------- 歌曲清單 ----------
  const played = (s) => { const y = $('#year').value, p = $('#plat').value, n = y ? s.y[y] || [0, 0, 0, 0] : s.n; return p === '' ? sum(n) : n[+p]; };
  // 和 played 用同樣的年份、平台篩選；YouTube 紀錄沒有播放長度，一律是 0
  const listened = (s) => { const y = $('#year').value, p = $('#plat').value, times = y ? [s.time[y] || [0, 0, 0, 0]] : Object.values(s.time); return sum(times.map((t) => (p === '' ? sum(t) : t[+p]))); };
  const span = (ms) => { const minutes = Math.round(ms / 60000), hours = Math.floor(minutes / 60); return hours ? `${int(hours)} 小時 ${minutes % 60} 分` : `${minutes} 分`; };
  let mode = store.get('mode') === 'wall' ? 'wall' : 'list';
  const who = (s) => s.artist || '未知歌手';
  function songs() {
    const words = $('#q').value.trim().split(/\s+/).map(Core.norm).filter(Boolean), sort = $('#sort').value;
    let list = data.songs.map((s) => ({ s, n: played(s) })).filter((r) => r.n && words.every((w) => r.s.q.includes(w)));
    list.sort(sort === 'first' ? (a, b) => a.s.first - b.s.first : sort === 'new' ? (a, b) => b.s.first - a.s.first : (a, b) => b.n - a.n || a.s.first - b.s.first);
    $('#count').textContent = list.length ? `${int(list.length)} 首歌曲，日期為第一次聽到的時間` : '沒有符合條件的歌曲。';
    $$('.seg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    const out = []; let mark = '';
    for (const { s, n } of list.slice(0, shown)) {
      if (sort !== 'plays') { const d = new Date(s.first), m = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月`; if (m !== mark) { out.push(el('li', 'mark', m)); mark = m; } }
      const b = mode === 'wall' ? el('button', 'w', Covers.tile(s), el('b', '', s.title), el('span', 'a', ymd(s.first)))
        : el('button', 'has', Covers.tile(s), el('b', '', s.title), el('span', 'd', ymd(s.first)), el('span', 'a', who(s)), el('span', 'p', `${int(n)} 次`, listened(s) ? el('small', '', span(listened(s))) : null));
      b.type = 'button'; b.onclick = () => open(s); out.push(el('li', '', b));
    }
    $('#list').className = mode === 'wall' ? 'songs wall' : 'songs'; $('#list').replaceChildren(...out);
    $('#more').hidden = list.length <= shown;
  }
  const mini = (s, sub) => { const b = el('button', 'mini', Covers.tile(s), el('b', '', s.title), el('span', '', sub)); b.type = 'button'; b.onclick = () => open(s); return b; };
  function today() {
    const { kind, list } = Core.onThisDay(data.songs, Date.now());
    $('#today-when').textContent = { day: '往年今日', near: '往年此時', closest: '最接近今天', none: '往年今日' }[kind]; $('#today-n').textContent = `${list.length} 首`;
    $('#today-l').replaceChildren(...(list.length ? list.map(({ s, a }) => mini(s, `${a.ago} 年前・${ymd(s.first).slice(5)}`)) : [el('p', 'fine', '紀錄滿一年後會顯示在這裡')]));
  }
  // 往年今日在手機上預設收合，寬畫面固定展開
  const narrow = matchMedia('(max-width:560px)');
  const fold = () => { $('#today').open = !narrow.matches; $('#today summary').tabIndex = narrow.matches ? 0 : -1; };
  narrow.addEventListener('change', () => { fold(); if (data && location.hash === '#recap') recap(); }); fold();
  function mosaic() {
    const best = [...data.songs].sort((a, b) => sum(b.n) - sum(a.n)).slice(0, 36);
    $('#mosaic').replaceChildren(...Array.from({ length: 36 }, (_, i) => Covers.tile(best[i % best.length], 'sq')));
  }

  // ---------- 年度回顧 ----------
  const topSongs = (y) => data.songs.map((s) => ({ s, n: sum(s.y[y] || [0]) })).filter((x) => x.n).sort((a, b) => b.n - a.n || a.s.first - b.s.first);
  function topArtists(y) {
    const m = new Map();
    for (const { s, n } of topSongs(y)) { if (!s.artist) continue; const k = Core.norm(s.artist) || s.artist, o = m.get(k) || { n: 0, s }; o.n += n; m.set(k, o); }
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 5);
  }
  const RIDES = [
    { name: '清晨', from: 5, to: 11, when: '清晨 5 點到上午 11 點' },
    { name: '午後', from: 11, to: 17, when: '上午 11 點到下午 5 點' },
    { name: '傍晚', from: 17, to: 22, when: '下午 5 點到晚上 10 點' },
    { name: '深夜', from: 22, to: 29, when: '晚上 10 點到清晨 5 點' },
  ];
  function ride(hours) {
    const all = sum(hours) || 1, rs = RIDES.map((r, i) => { let n = 0; for (let h = r.from; h < r.to; h++) n += hours[h % 24]; return { ...r, i, n, avg: n / (r.to - r.from), pct: Math.round((n / all) * 100) }; });
    return rs.sort((a, b) => b.avg - a.avg)[0];
  }
  const svg = (tag, at, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
  function sky(i) { // 時段插畫：日出、正午、黃昏、月夜
    const bg = ['#8ecbe8', '#58b0dc', '#f36c21', '#0d1c38'][i], hill = ['#2f6b4f', '#2f6b4f', '#8f2f1c', '#1d3a6b'][i];
    const e = svg('svg', { viewBox: '0 0 400 260', role: 'img', 'aria-label': RIDES[i].name + '的插畫' }, svg('rect', { width: 400, height: 260, fill: bg }));
    if (i === 3) { e.append(svg('path', { d: 'M300 40a44 44 0 1 0 34 72 36 36 0 0 1-34-72z', fill: '#ffd24a' })); for (const [x, y, r] of [[50, 50, 3], [110, 90, 2], [170, 36, 3], [220, 80, 2], [80, 130, 2], [350, 140, 3], [250, 130, 2]]) e.append(svg('circle', { cx: x, cy: y, r, fill: '#fff' })); }
    else { e.append(svg('circle', { cx: [90, 300, 310][i], cy: [170, 62, 165][i], r: [46, 36, 54][i], fill: '#ffd24a' })); if (i < 2) e.append(svg('path', { d: 'M150 70h80a16 16 0 0 0-6-31 28 28 0 0 0-52-4 18 18 0 0 0-22 35z', fill: '#fff' })); }
    e.append(svg('path', { d: 'M0 180 80 130l70 40 90-66 90 60 70-30v126H0z', fill: hill }), svg('rect', { y: 222, width: 400, height: 38, fill: '#1b1512' }));
    e.append(svg('rect', { x: -10, y: 166, width: 270, height: 52, rx: 8, fill: '#fff' }), svg('path', { d: 'M250 166h30c26 0 42 24 46 46 1 4-2 6-5 6h-71z', fill: '#fff' }), svg('rect', { x: 0, y: 198, width: 322, height: 9, fill: '#17539b' }));
    for (const x of [12, 52, 92, 132, 172, 212]) e.append(svg('rect', { x, y: 175, width: 28, height: 17, fill: '#ffd24a' }));
    for (const x of [30, 54, 190, 214, 290]) e.append(svg('circle', { cx: x, cy: 219, r: 7, fill: '#1b1512' }));
    return e;
  }
  function clock(hours) {
    const m = Math.max(1, ...hours), g = svg('svg', { viewBox: '-150 -150 300 300', class: 'clock', role: 'img', 'aria-label': `24 小時聆聽時鐘，最多的是 ${hours.indexOf(m)} 點，${m} 次` });
    g.append(svg('circle', { r: 118, class: 'ring' }));
    hours.forEach((n, h) => { const a = (h / 24) * 2 * Math.PI - Math.PI / 2, b = a + (2 * Math.PI) / 24 - 0.035, r0 = 46, r1 = 46 + 72 * (n / m), p = (r, t) => `${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`; g.append(svg('path', { d: `M${p(r0, a)}L${p(r1, a)}A${r1} ${r1} 0 0 1 ${p(r1, b)}L${p(r0, b)}A${r0} ${r0} 0 0 0 ${p(r0, a)}z`, class: n === m ? 'max' : 'seg' })); });
    for (const [h, x, y] of [[0, 0, -128], [6, 135, 5], [12, 0, 140], [18, -135, 5]]) g.append(svg('text', { x, y, 'text-anchor': 'middle' }, String(h)));
    g.append(svg('text', { y: 8, 'text-anchor': 'middle', class: 'mid' }, `${hours.indexOf(m)} 點`));
    return g;
  }
  function calendar(y, days, out) {
    const start = new Date(+y, 0, 1), lead = start.getDay(), last = new Date(+y, 11, 31), m = Math.max(1, ...Object.values(days)), W = 15;
    // 手機改成一個月一格、兩欄直排，格子才夠大
    const byMonth = narrow.matches, wide = 7 * W + 12, tall = 6 * W + 26;
    const g = svg('svg', { viewBox: byMonth ? `0 0 ${2 * wide - 12} ${6 * tall}` : `0 0 ${54 * W} ${7 * W + 22}`, width: byMonth ? '100%' : 54 * W, class: 'cal', role: 'img', 'aria-label': `${y} 年每天的播放次數，有 ${Object.keys(days).length} 天聽了歌，最多一天 ${m} 次` });
    let k = lead;
    for (const d = new Date(start); d <= last; d.setDate(d.getDate() + 1), k++) {
      const n = days[d.getTime()] || 0, month = d.getMonth();
      const left = byMonth ? (month % 2) * wide : 0, top = byMonth ? Math.floor(month / 2) * tall : 0;
      const x = byMonth ? left + d.getDay() * W : Math.floor(k / 7) * W;
      const row = byMonth ? Math.floor((d.getDate() - 1 + new Date(+y, month, 1).getDay()) / 7) : k % 7;
      if (d.getDate() === 1) g.append(svg('text', { x: byMonth ? left : x, y: top + 13 }, `${month + 1} 月`));
      g.append(svg('rect', { x, y: top + 20 + row * W, width: 12, height: 12, rx: 3, class: n ? 'on' : 'off', 'fill-opacity': n ? (0.25 + 0.75 * Math.sqrt(n / m)).toFixed(2) : 1, 'data-t': d.getTime(), 'data-n': n }));
    }
    const show = (e) => { const c = e.target.closest('rect'); if (c) out.textContent = `${ymd(+c.dataset.t)}：${+c.dataset.n ? int(+c.dataset.n) + ' 次' : '沒有紀錄'}`; };
    g.addEventListener('pointermove', show); g.addEventListener('click', show);
    return g;
  }
  function recap() {
    const ys = Object.keys(data.years).sort((a, b) => b - a);
    if (!data.years[year]) year = ys[0];
    $('#years').replaceChildren(...ys.map((y) => { const b = el('button', '', y); b.type = 'button'; b.setAttribute('aria-pressed', y === year); b.onclick = () => { year = y; recap(); $$('#years button').find((x) => x.textContent === y).focus({ preventScroll: true }); }; return b; }));
    const r = data.years[year], total = sum(r.n), all = topSongs(year), ts = all.slice(0, 5), ta = topArtists(year), rd = ride(r.hours), mm = Math.max(1, ...r.months.map(sum));
    const fresh = all.filter((x) => new Date(x.s.first).getFullYear() === +year).slice(0, 12), loop = r.loop && data.songs[r.loop.id], one = ts[0];
    const wrap = (cls, ...k) => el('div', 'band ' + cls, el('div', 'wrap', ...k));
    const months = el('div', 'bars', ...r.months.map((m) => el('div', '', ...[3, 2, 1, 0].map((i) => { const b = el('i', CLASSES[i]); b.style.height = (m[i] / mm) * 100 + '%'; return b; }))));
    months.setAttribute('role', 'img'); months.setAttribute('aria-label', '每月播放次數：' + r.months.map((m, i) => `${i + 1} 月 ${sum(m)} 次`).join('，'));
    const share = (cls) => { const b = el('button', 'btn ' + cls, '匯出圖片'), st = el('p', 'status'); b.type = 'button'; st.setAttribute('role', 'status'); b.onclick = () => shareImage(async () => Card.year({ year, total: int(total), ride: rd.name, rideNote: `${rd.pct}% 的播放在${rd.when}`, songs: await Promise.all(ts.map(async (x) => ({ title: x.s.title, artist: who(x.s), art: await art(x.s) }))), fresh: `新歌 ${int(r.fresh)} 首` }), `初聽-${year}.png`, st); return el('div', '', b, st); };
    const collage = el('div', 'collage', ...all.slice(0, 9).map((x) => Covers.tile(x.s, 'sq'))); collage.setAttribute('aria-hidden', 'true');
    const say2 = el('p', 'fine', '選取日期可查看當天的播放次數'); say2.setAttribute('aria-live', 'polite');
    const scroll = el('div', 'cal-box', calendar(year, r.days, say2)); scroll.tabIndex = 0; scroll.setAttribute('role', 'group'); scroll.setAttribute('aria-label', narrow.matches ? '全年日曆' : '全年日曆，可左右捲動');
    const split = el('div', 'split', ...r.n.map((n, i) => { const b = el('i', CLASSES[i]); b.style.width = (n / total) * 100 + '%'; return b; })); split.setAttribute('aria-hidden', 'true');
    const key = el('ul', 'key', ...r.n.map((n, i) => n > 0 && el('li', '', el('i', CLASSES[i]), `${NAMES[i]} ${Math.round((n / total) * 100) || '<1'}%`)));
    const big = one && el('button', 'champ', Covers.tile(one.s, 'lg'), el('span', '', el('small', '', '最常聽的歌曲'), el('b', '', one.s.title), el('span', '', who(one.s)), el('strong', '', `${int(one.n)} 次`))); if (big) { big.type = 'button'; big.onclick = () => open(one.s); }
    $('#recap').replaceChildren(
      wrap('o poster', el('div', '', el('p', 'yy', year), el('p', 'huge', int(total)), el('p', 'big', `次播放${r.ms ? `，${[0, 3].filter((i) => r.n[i]).map((i) => NAMES[i]).join(' 與 ')} 共 ${int(Math.round(r.ms / 36e5))} 小時` : ''}`), share('dark')), collage),
      wrap('n ride', el('div', 'pic', sky(rd.i)), el('div', '', el('p', '', '最常聽歌的時段'), el('h2', '', rd.name), el('p', 'big', `${rd.pct}% 的播放在${rd.when}`))),
      wrap('', big, el('div', 'cols', el('section', '', el('h2', '', '其他熱門歌曲'), el('ol', 'rank', ...ts.slice(1).map((x, i) => { const b = el('button', '', el('i', '', String(i + 2)), Covers.tile(x.s), el('span', '', x.s.title, el('small', '', who(x.s))), el('span', '', `${int(x.n)} 次`)); b.type = 'button'; b.onclick = () => open(x.s); return el('li', '', b); }))),
        el('section', '', el('h2', '', '最常聽的歌手'), el('div', 'yr art', ...ta.map((x) => { const b = el('i'); b.style.width = (x.n / ta[0].n) * 100 + '%'; return el('div', '', el('span', '', x.s.artist), el('span', 'track', b), el('span', '', `${int(x.n)} 次`)); }))))),
      wrap('s', el('h2', '', `全年有 ${int(Object.keys(r.days).length)} 天的播放紀錄`), scroll, say2, el('div', 'cols facts2', el('div', '', el('small', '', '播放次數最多的一天'), el('b', '', ymd(r.top.day)), el('span', '', `${int(r.top.n)} 次播放`)), loop && r.loop.n > 2 && el('div', '', el('small', '', '單日播放最多的歌曲'), el('b', '', loop.title), el('span', '', `${ymd(r.loop.day)}，${int(r.loop.n)} 次`)))),
      wrap('', el('div', 'cols', el('section', '', el('h2', '', '每月播放次數'), key, months, el('div', 'axis', el('span', '', '1 月'), el('span', '', '6 月'), el('span', '', '12 月')), split), el('section', '', el('h2', '', '聆聽時段'), clock(r.hours)))),
      ...(fresh.length ? [wrap('b', el('h2', '', `${year} 年第一次聽到的歌曲（${int(r.fresh)} 首）`), el('p', '', '依播放次數排序'), (() => { const d = el('div', 'strip', ...fresh.map((x) => mini(x.s, ymd(x.s.first).slice(5)))); d.tabIndex = 0; d.setAttribute('role', 'group'); d.setAttribute('aria-label', '第一次聽到的歌曲'); return d; })())] : []),
      wrap('last', el('h2', '', `匯出 ${year} 年度回顧`), share('dark')));
  }

  // ---------- 分享 ----------
  async function shareImage(make, name, status) {
    if (inApp) return $('#ext').showModal();
    status.textContent = '產生圖片中…';
    try {
      const blob = await make(), file = new File([blob], name, { type: 'image/png' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); status.textContent = ''; return; } catch (e) { if (e.name === 'AbortError') { status.textContent = ''; return; } }
      }
      await preview(blob, name); status.textContent = '';
    } catch { status.textContent = '圖片產生失敗，請再試一次'; }
  }
  // 不支援分享檔案的瀏覽器：先把圖放到畫面上，可長按或下載
  async function preview(blob, name) {
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
    $('#shot-img').src = url; $('#shot-save').onclick = () => save(blob, name); $('#shot').showModal();
  }
  function save(blob, name) { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  function ics() {
    const now = new Date(), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), day = (n) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n); return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}`; };
    const ev = (n, s) => ['BEGIN:VEVENT', `UID:${stamp}-${n}@first-listen`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(n)}`, `DTEND;VALUE=DATE:${day(n + 1)}`, `SUMMARY:${s}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${s}`, 'TRIGGER:PT10H', 'END:VALARM', 'END:VEVENT'];
    save(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//first-listen//ZH', ...ev(5, '查看 Spotify 資料下載通知（帳戶資料）'), ...ev(30, '查看 Spotify 資料下載通知（長期串流播放記錄）'), 'END:VCALENDAR', ''].join('\r\n')], { type: 'text/calendar' }), 'spotify-reminder.ics');
  }

  // ---------- 繪製與換頁 ----------
  function draw() {
    const has = !!(data && data.songs.length);
    $$('[data-need-data]').forEach((e) => { e.hidden = !has; }); $('#data').hidden = !has;
    if (!has) return;
    $('#keep').closest('label').hidden = sample;
    $('#keep-ask').hidden = sample || !!store.get('keep'); $('#keep-top').checked = false; $('#keep-ask-text').textContent = KEEP_ASK;
    $('#songs-sum').textContent = `共 ${int(data.songs.length)} 首歌曲`; today(); mosaic();
    const y = $('#year').value; $('#year').replaceChildren(new Option('全部年份', ''), ...Object.keys(data.years).sort((a, b) => b - a).map((v) => new Option(v + ' 年', v))); $('#year').value = data.years[y] ? y : '';
    $('#cover').replaceChildren(...['S', 'M', 'Y', 'A'].filter((k) => data.sources[k] && data.sources[k].n).map((k) => { const s = data.sources[k]; return el('li', '', `${PLAT[k]}：${ymd(s.from)} 到 ${ymd(s.to)}，${int(s.n)} 次${k === 'S' && !s.full ? '（僅過去一年）' : ''}`); }));
  }
  let lastView = null;
  function route() {
    let v = location.hash.slice(1) || 'home';
    if (!['home', 'guide', 'songs', 'recap'].includes(v)) return;
    if ((v === 'songs' || v === 'recap') && !(data && data.songs.length)) v = 'home';
    $$('.view').forEach((e) => { e.hidden = e.id !== 'v-' + v; });
    $$('nav a').forEach((a) => { a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    if (data && data.songs.length) $('#data').hidden = v === 'guide' || v === 'home';
    $('#sample-bar').hidden = !(sample && (v === 'songs' || v === 'recap'));
    if (v === 'songs') songs(); if (v === 'recap') recap();
    if (lastView !== null && lastView !== v) { scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
    lastView = v;
  }

  // ---------- 事件 ----------
  for (const id of ['#file', '#file2']) $(id).addEventListener('change', (e) => { add(e.target.files); e.target.value = ''; });
  let depth = 0; const drop = $('#drop');
  addEventListener('dragenter', () => { depth++; drop.classList.add('over'); }); addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; drop.classList.remove('over'); } });
  addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); depth = 0; drop.classList.remove('over'); if (e.dataTransfer) add(e.dataTransfer.files); });
  $('#try').onclick = () => { if (!busy) send({ type: 'plays', plays: makeSample() }); };
  let timer; $('#q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { shown = 50; songs(); }, 120); });
  for (const id of ['#year', '#plat', '#sort']) $(id).addEventListener('change', () => { shown = 50; songs(); });
  $$('.seg button').forEach((b) => { b.onclick = () => { mode = b.dataset.mode; store.set('mode', mode); songs(); }; });
  $('#lucky').onclick = () => { const often = data.songs.filter((s) => sum(s.n) >= 5), from = often.length > 5 ? often : data.songs; open(from[Math.floor(Math.random() * from.length)]); };
  $('#more').onclick = () => { shown += 50; songs(); };
  Guide.mount($('#guide-box'), { ics, load: () => store.get('guide'), save: (v) => store.set('guide', v) });
  $('#keep-top').addEventListener('change', (e) => { $('#keep').checked = e.target.checked; $('#keep').dispatchEvent(new Event('change')); });
  $('#keep').addEventListener('change', (e) => { $('#keep-top').checked = e.target.checked; if (!e.target.checked) $('#keep-ask-text').textContent = KEEP_ASK; store.set('keep', e.target.checked ? '1' : null); send({ type: e.target.checked ? 'save' : 'forget' }); });
  $('#clear').onclick = () => { $('#wipe').returnValue = ''; $('#wipe').showModal(); };
  $('#wipe').addEventListener('click', (e) => { if (e.target === $('#wipe')) $('#wipe').close(); });
  $('#wipe').addEventListener('close', () => { if ($('#wipe').returnValue !== 'clear') return; store.set('keep', null); $('#keep').checked = false; send({ type: 'forget' }); send({ type: 'reset' }); });
  $('#share').onclick = () => { const s = current.s, i = info(s); if ($('#hide-time').checked) i.time = week(s.first); shareImage(async () => Card.ticket({ ...i, art: await art(s) }), `初聽-${s.title.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}.png`, $('#share-status')); };
  $('#dlg').addEventListener('click', (e) => { if (e.target === $('#dlg')) $('#dlg').close(); });
  $('#shot').addEventListener('click', (e) => { if (e.target === $('#shot')) $('#shot').close(); });
  if (inApp) {
    const url = location.origin + location.pathname, android = /Android/i.test(navigator.userAgent);
    // LINE 認得 openExternalBrowser；Android 其他 App 用 intent 叫出 Chrome；iOS 沒有可靠的跳轉方式，只能請使用者自己開
    const href = inApp === 'line' ? url + '?openExternalBrowser=1' : android ? `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end` : '';
    if (href) $('#ext-open').href = href; else $('#ext-open').hidden = true;
    $('#ext-url').textContent = url;
    $('#ext-copy').onclick = async () => { try { await navigator.clipboard.writeText(url); $('#ext-status').textContent = '已複製連結'; } catch { $('#ext-status').textContent = '無法複製，請長按上方網址'; } };
    $('#ext').addEventListener('click', (e) => { if (e.target === $('#ext')) $('#ext').close(); });
    $('#ext').showModal(); // 一進站就提醒，免得匯入完才發現要換瀏覽器重來
  }
  $('#autoplay').checked = store.get('autoplay') !== '0';
  $('#autoplay').addEventListener('change', (e) => store.set('autoplay', e.target.checked ? null : '0'));
  $('#dlg').addEventListener('close', () => $('#dlg-player').replaceChildren()); // 關掉彈窗就停止播放
  addEventListener('hashchange', route);

  const DEMO = [['青い自転車', '水無瀬アオ', 'YouTube Music', '2024.02.18', '星期日　下午 16:07', 67], ['巷口第七盞燈', '林時雨', 'Spotify', '2022.11.30', '星期三　凌晨 01:12', 208], ['末班車還沒來', '晚風便利店', 'YouTube', '2021.10.03', '星期日　晚上 21:33', 164]];
  $$('.fan .ticket').forEach((b, i) => { const [title, artist, on, date, time, n] = DEMO[i]; ticket(b, { title, artist, on, date, time, count: `共播放 ${n} 次`, days: '範例' }); });
  $('#demo-day').textContent = ymd(Date.now()).slice(5); $('#demo-year').textContent = new Date().getFullYear();
  // 人像、風景、物件、動物、抽象交錯，各用不同配色
  $('#demo-wall').append(...[3, 14, 29, 42, 17, 0, 53, 32, 48, 41, 15, 11].map((n, i) => Covers.tile({ id: 'd' + i, title: '', art: n + 256 * ((i * 5) % 16), cover: {} }, 'sq')));
  route();
  if (store.get('keep')) { $('#keep').checked = true; send({ type: 'load' }); }
})();
