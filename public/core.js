/* 解析匯出檔、合併同一首歌、計算統計。純函式，不碰畫面，也不連網。 */
(function (root) {
  'use strict';

  // ---------- 文字正規化 ----------
  const t2s = new Map();
  for (let i = 0; i < (root.T2S || '').length; i += 2) t2s.set(root.T2S[i], root.T2S[i + 1]);
  const simp = (s) => { let o = ''; for (const c of s) o += t2s.get(c) || c; return o; };
  const fold = (s) => simp(String(s || '').normalize('NFKC')).toLowerCase();
  const norm = (s) => fold(s).replace(/[^\p{L}\p{N}]+/gu, '');

  // 不同演出版本不合併（伴奏、翻唱、現場、管樂改編……）
  const VARIANTS = [
    /\binstrumental\b|伴奏|\bkaraoke\b|\boff vocal\b|\bktv\b/, /\bcover(ed)?\b|翻唱|歌ってみた|弹いてみた/, /\bpiano\b|钢琴|ピアノ|演奏/,
    /\blive\b|现场|演唱会/, /\bremix\b|\bmashup\b/, /\bacoustic\b|不插电/, /\bsheets?( music)?\b|\btutorial\b|教学|乐谱/, /music box|八音盒|オルゴール/,
    /吹奏|管乐|\b(wind|concert|brass) (band|orchestra|ensemble)\b/, /\breaction\b|反应/, /\b(sped up|slowed|nightcore|8d)\b|加速版|降调/, /大合唱|\bchoir\b/,
  ];
  const variant = (title) => { const f = fold(title); return VARIANTS.map((r) => (r.test(f) ? 1 : 0)).join(''); };

  // ---------- 檔案辨識 ----------
  const base = (p) => p.split('/').pop();
  function kindOf(path) {
    const b = base(path);
    if (/^(Streaming_History_(Audio|Video)|endsong|endvideo).*\.json$/i.test(b)) return 'spotify';
    if (/^StreamingHistory(_music)?_?\d*\.json$/i.test(b)) return 'spotify-basic';
    if (/^(watch-history|觀看記錄|观看记录|再生履歴)\.(json|html)$/i.test(b)) return 'youtube';
    if (/YouTube/i.test(path) && /^(My ?Activity|我的活動|我的活动|マイ ?アクティビティ)\.(json|html)$/i.test(b)) return 'activity';
    if (/^Apple[ _]Music[ _-]+Play History Daily Tracks.*\.csv$/i.test(b)) return 'apple';
    return null;
  }
  // 單獨丟進來、檔名被改過的檔案，用內容判斷
  function sniff(text) {
    const h = text.slice(0, 4000);
    if (/^[^\n]*Track Description/.test(h) && /^[^\n]*Date Played/.test(h)) return 'apple';
    if (/"ms_played"/.test(h)) return 'spotify';
    if (/"msPlayed"/.test(h) && /"endTime"/.test(h)) return 'spotify-basic';
    if (/"titleUrl"|"header"\s*:\s*"YouTube/.test(h)) return 'activity';
    if (/outer-cell|mdl-/.test(h) || text.includes('outer-cell')) return 'activity';
    return null;
  }

  const SEP = '\u0001';

  // ---------- Spotify ----------
  // 播放紀錄：{t: 開始時間, p: S|B|M|Y|A, n: 歌名, a: 歌手, ms, id}
  function parseSpotify(text) {
    const out = [];
    for (const x of JSON.parse(text)) {
      const n = x.master_metadata_track_name;
      if (!n) continue; // Podcast、有聲書
      const end = Date.parse(x.ts), ms = +x.ms_played || 0;
      if (Number.isFinite(end)) out.push({ t: end - ms, p: 'S', n, a: x.master_metadata_album_artist_name || '', ms, id: x.spotify_track_uri || '' });
    }
    return out;
  }
  function parseSpotifyBasic(text) {
    const out = [];
    for (const x of JSON.parse(text)) {
      if (!x.trackName || x.trackName === 'Unknown Track') continue;
      const end = Date.parse(x.endTime.replace(' ', 'T') + ':00Z'), ms = +x.msPlayed || 0;
      if (Number.isFinite(end)) out.push({ t: end - ms, p: 'B', n: x.trackName, a: x.artistName || '', ms, id: '' });
    }
    return out;
  }

  // ---------- Apple Music ----------
  function csvRows(text) {
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') field += c;
        else if (text[i + 1] === '"') { field += c; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
      else field += c;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows;
  }
  // 只讀「每日播放紀錄」：Play Activity 的新版匯出沒有歌手欄位
  // shortcut: 時間只精確到小時（Hours 欄為 UTC）；需要分秒時再接 Play Activity
  function parseApple(text) {
    const [head = [], ...rows] = csvRows(text), column = (name) => head.findIndex((h) => h.trim() === name);
    const date = column('Date Played'), track = column('Track Description'), duration = column('Play Duration Milliseconds'), count = column('Play Count'), hour = column('Hours');
    if (date < 0 || track < 0 || duration < 0) throw new Error('Apple Music 的欄位與預期不同，無法讀取');
    const out = [], seen = new Map();
    for (const row of rows) {
      const day = /^(\d{4})-?(\d\d)-?(\d\d)/.exec(row[date] || ''), description = (row[track] || '').trim();
      const times = count < 0 ? 1 : Math.floor(+row[count] || 0);
      if (!day || !description || times < 1) continue;
      const cut = description.indexOf(' - '), a = cut < 0 ? '' : description.slice(0, cut).trim(), n = cut < 0 ? description : description.slice(cut + 3).trim();
      const hours = String(row[hour] || '').split(',').filter((h) => h.trim()).map(Number).filter((h) => h >= 0 && h <= 23);
      const ms = Math.round((+row[duration] || 0) / times), [, year, month, dayOfMonth] = day.map(Number);
      for (let i = 0; i < times; i++) {
        const base = hours.length ? Date.UTC(year, month - 1, dayOfMonth, hours[i % hours.length]) : new Date(year, month - 1, dayOfMonth, 12).getTime();
        // 同一小時的多次播放各差一秒；重複匯入同一份檔案時會得到同樣的時間，可以去重複
        const key = base + SEP + n + SEP + a, index = seen.get(key) || 0;
        seen.set(key, index + 1);
        out.push({ t: base + index * 1000, p: 'A', n, a, ms, id: '' });
      }
    }
    return out;
  }

  // ---------- YouTube / YouTube Music ----------
  const WATCHED = [/^Watched\s+(.+)$/s, /^(?:已觀看|已观看|觀看了|观看了|觀看過|觀看|观看)\s*[：:]?\s*(?:「([^「」]+)」|(.+?))$/s, /^(?:「([^「」]+)」|(.+?))\s*を視聴しました$/s, /^(.+?)\s*을\(를\) 시청했습니다\.?$/s];
  const stripWatched = (s) => { for (const r of WATCHED) { const m = r.exec(s); if (m) return (m[1] || m[2]).trim(); } return null; };
  const videoId = (u) => { const m = /[?&]v=([\w-]{6,})/.exec(u || ''); return m ? m[1] : ''; };
  function pushYT(out, header, rawTitle, url, channel, t, strict) {
    const id = videoId(url);
    if (!id || !Number.isFinite(t)) return;
    let title = stripWatched(rawTitle);
    if (title === null) { if (strict) return; title = rawTitle; }
    if (/^https?:\/\//.test(title)) title = ''; // 影片已刪除，只剩網址
    const music = /YouTube Music/i.test(header) || /^https?:\/\/music\./.test(url);
    out.push({ t, p: music ? 'M' : 'Y', n: channel ? title : '', a: channel || '', ms: 0, id });
  }
  function parseYTJson(text, strict) {
    const out = [];
    for (const x of JSON.parse(text)) {
      if (!x.titleUrl || (x.details || []).some((d) => /Google Ads|Google 廣告/.test(d.name || ''))) continue;
      pushYT(out, x.header || '', x.title || '', x.titleUrl, x.subtitles && x.subtitles[0] && x.subtitles[0].name, Date.parse(x.time), strict);
    }
    return out;
  }
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', emsp: ' ' };
  const unhtml = (s) => s.replace(/<[^>]*>/g, '').replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => {
    if (e[0] === '#') { const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : m; }
    return ENT[e] ?? m;
  });
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  // HTML 版只有時區縮寫（CST 可能是台灣也可能是美國），因此一律當成這台裝置的當地時間
  function parseDate(s) {
    s = s.normalize('NFKC').replace(/\s+/g, ' ');
    let y, mo, d, h, mi, se, half = '';
    let m = /(\d{4})\s*[年/.-]\s*(\d{1,2})\s*[月/.-]\s*(\d{1,2})日?,?\s*(凌晨|清晨|早上|上午|中午|下午|晚上|午前|午後)?\s*(\d{1,2}):(\d{2}):(\d{2})\s*(AM|PM)?/i.exec(s);
    if (m) { [, y, mo, d, , h, mi, se] = m.map((v) => +v); half = m[4] || m[8] || ''; }
    else if ((m = /([A-Z][a-z]{2})[a-z]*\.? (\d{1,2}), (\d{4}),? (\d{1,2}):(\d{2}):(\d{2})\s*(AM|PM)?/i.exec(s))) { mo = MON[m[1].toLowerCase()]; d = +m[2]; y = +m[3]; h = +m[4]; mi = +m[5]; se = +m[6]; half = m[7] || ''; }
    else if ((m = /(\d{1,2}) ([A-Z][a-z]{2})[a-z]*\.? (\d{4}),? (\d{1,2}):(\d{2}):(\d{2})\s*(AM|PM)?/i.exec(s))) { d = +m[1]; mo = MON[m[2].toLowerCase()]; y = +m[3]; h = +m[4]; mi = +m[5]; se = +m[6]; half = m[7] || ''; }
    if (!mo) return NaN;
    if (/下午|晚上|午後|PM/i.test(half) && h < 12) h += 12;
    if (/中午/.test(half) && h < 11) h += 12;
    if (/凌晨|清晨|早上|上午|午前|AM/i.test(half) && h === 12) h = 0;
    return new Date(y, mo - 1, d, h, mi, se).getTime();
  }
  function parseYTHtml(text, strict) {
    const out = [], mark = '<div class="outer-cell';
    let i = text.indexOf(mark);
    while (i >= 0) {
      const j = text.indexOf(mark, i + mark.length), cell = text.slice(i, j < 0 ? undefined : j);
      i = j;
      if (/Google Ads|Google 廣告/.test(cell)) continue;
      const head = unhtml((/mdl-typography--title">([\s\S]*?)<\/p>/.exec(cell) || [])[1] || '');
      const body = (/mdl-typography--body-1">([\s\S]*?)<\/div>/.exec(cell) || [])[1];
      if (!body) continue;
      const lines = body.split(/<br\s*\/?>/i).filter((l) => l.trim());
      const url = unhtml((/<a href="([^"]*)"/.exec(lines[0]) || [])[1] || '');
      const chan = lines.length > 2 && /href="[^"]*\/(channel\/|@|user\/|c\/)/.test(lines[1]) ? unhtml(lines[1]).trim() : '';
      pushYT(out, head, unhtml(lines[0]).trim(), url, chan, parseDate(unhtml(lines[lines.length - 1])), strict);
    }
    return out;
  }

  function parse(text, kind) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    kind = kind || sniff(text);
    if (kind === 'spotify') return parseSpotify(text);
    if (kind === 'spotify-basic') return parseSpotifyBasic(text);
    if (kind === 'apple') return parseApple(text);
    if (kind === 'youtube' || kind === 'activity') {
      const strict = kind === 'activity';
      return /^\s*\[/.test(text) ? parseYTJson(text, strict) : parseYTHtml(text, strict);
    }
    return null;
  }

  // ---------- 去除重複 ----------
  function dedupe(plays) {
    const out = [], yt = new Map(), sp = new Map(), apple = new Set();
    let from = Infinity, to = -Infinity;
    for (const p of plays) if (p.p === 'S') { if (p.t < from) from = p.t; if (p.t > to) to = p.t; }
    for (const p of plays) {
      if (p.p === 'A') { const k = p.t + SEP + p.n + SEP + p.a; if (!apple.has(k)) { apple.add(k); out.push(p); } continue; }
      if (p.p === 'S' || p.p === 'B') {
        if (p.p === 'B' && p.t >= from && p.t <= to) continue; // 完整版涵蓋的期間以完整版為準
        const k = norm(p.n) + '|' + p.ms; if (!sp.has(k)) sp.set(k, []); sp.get(k).push(p); continue; }
      const k = Math.floor(p.t / 1000) + '|' + p.id;
      const at = yt.get(k);
      if (at === undefined) yt.set(k, out.push(p) - 1); else if (!out[at].n && p.n) out[at] = p; // 較新的匯出裡影片可能已刪除，沒有歌名
    }
    // 不同時間匯出的 Spotify 檔案，同一次播放可能差一兩秒；基本版只精確到分鐘
    for (const g of sp.values()) {
      const full = g.filter((p) => p.p === 'S').sort((x, y) => x.t - y.t), kept = [];
      const near = (list, p, tol) => list.some((q) => Math.abs(q.t - p.t) <= Math.min(tol, Math.max(0, p.ms - 1)));
      for (const p of full) { const q = kept[kept.length - 1]; if (!(q && p.t - q.t <= Math.min(3000, Math.max(0, p.ms - 1)))) kept.push(p); }
      const basic = [];
      for (const p of g) if (p.p === 'B' && !near(kept, p, 90000) && !basic.some((q) => q.t === p.t)) basic.push(p);
      for (const p of kept) out.push(p);
      for (const p of basic) out.push(p);
    }
    return out.sort((x, y) => x.t - y.t);
  }

  // ---------- 合併同一首歌 ----------
  const MIN_MS = 30000;
  const isTopic = (a) => / - Topic$/.test(a);
  const artistOf = (p) => p.a.replace(/ - Topic$/, '').trim();
  const LOOKS_MUSIC = /official\s*(music\s*)?(video|audio|mv)|\bM\/?V\b|lyrics?\b|歌詞|歌词|主題曲|主题曲/i;
  const keyOf = (n, a) => (norm(n) || n) + SEP + (norm(a) || a);

  function groupSongs(plays) {
    const ytm = new Set();
    for (const p of plays) if (p.p === 'M') ytm.add(p.id);
    // canon：歌名乾淨的來源（Spotify、YouTube 的 Topic 頻道）
    const canon = new Map(), other = new Map();
    for (const p of plays) {
      if (!p.n) continue;
      const a = artistOf(p), k = keyOf(p.n, a), clean = p.p === 'S' || p.p === 'B' || p.p === 'A' || (isTopic(p.a) && a !== 'Release');
      if (clean) { if (!canon.has(k)) canon.set(k, { n: p.n, a, sp: p.p === 'S' || p.p === 'B' }); else if (p.p === 'S' && !canon.get(k).sp) canon.set(k, { n: p.n, a, sp: true }); }
      else if (!other.has(k)) other.set(k, { n: p.n, a, music: false });
      if (!clean && (p.p === 'M' || ytm.has(p.id) || isTopic(p.a) || LOOKS_MUSIC.test(p.n))) other.get(k).music = true;
    }
    const byTitle = new Map(), byHead = new Map();
    for (const [k, v] of canon) {
      const [t, a] = k.split(SEP);
      if (!byTitle.has(t)) byTitle.set(t, new Set());
      byTitle.get(t).add(k);
      const latin = /^[\x00-\x7f]*$/.test(t);
      if (t.length >= (latin ? 5 : 3) && a.length >= 2) { const h = t.slice(0, 3); if (!byHead.has(h)) byHead.set(h, []); byHead.get(h).push({ k, t, a, v: variant(v.n) }); }
    }
    const map = new Map(), rest = new Map();
    for (const [k, v] of other) {
      if (canon.has(k)) { map.set(k, k); continue; }
      const [t, a] = k.split(SEP), same = byTitle.get(t);
      if (a === 'release' && same && same.size === 1) { map.set(k, [...same][0]); continue; }
      let best = null; const vr = variant(v.n);
      for (let i = 0; i + 3 <= t.length; i++) for (const c of byHead.get(t.slice(i, i + 3)) || [])
        if ((!best || c.t.length > best.t.length) && t.startsWith(c.t, i) && c.v === vr && (a.includes(c.a) || t.replace(c.t, '').includes(c.a))) best = c;
      if (best) map.set(k, best.k);
      else if (v.music) { map.set(k, k); if (!rest.has(a)) rest.set(a, []); rest.get(a).push(k); }
    }
    // 同一頻道裡，短標題完整包含在長標題中，視為同一首
    for (const ks of rest.values()) {
      if (ks.length < 2 || ks.length > 3000) continue;
      ks.sort((x, y) => x.length - y.length);
      const heads = [];
      for (const k of ks) {
        const t = k.split(SEP)[0], vr = variant(other.get(k).n), b = heads.find((h) => t.includes(h.t) && h.v === vr);
        if (b) map.set(k, b.k); else if (t.length >= 8) heads.push({ k, t, v: vr });
      }
    }
    return { of: (p) => { if (!p.n) return null; const k = keyOf(p.n, artistOf(p)); return canon.has(k) ? k : map.get(k) || null; }, info: (k) => canon.get(k) || other.get(k) };
  }

  // ---------- 統計 ----------
  const IDX = { S: 0, B: 0, M: 1, Y: 2, A: 3 };
  function build(raw) {
    const plays = dedupe(raw), g = groupSongs(plays), songs = new Map(), years = {}, sources = {}, dayAll = new Map(), daySong = new Map();
    for (const p of plays) {
      const src = p.p === 'B' ? 'S' : p.p, s = sources[src] || (sources[src] = { from: p.t, to: p.t, n: 0, full: false });
      s.to = p.t; if (p.p === 'S') s.full = true;
      if ((src === 'S' || src === 'A') && p.ms < MIN_MS) continue;
      const k = g.of(p);
      if (!k && p.p !== 'M') continue; // 一般 YouTube 影片，不是音樂
      s.n++;
      const d = new Date(p.t), yr = d.getFullYear(), i = IDX[p.p];
      const y = years[yr] || (years[yr] = { n: [0, 0, 0, 0], ms: 0, months: Array.from({ length: 12 }, () => [0, 0, 0, 0]), hours: Array(24).fill(0), days: {}, fresh: 0 });
      y.n[i]++; y.ms += p.ms; y.months[d.getMonth()][i]++; y.hours[d.getHours()]++;
      const day = new Date(yr, d.getMonth(), d.getDate()).getTime();
      y.days[day] = (y.days[day] || 0) + 1;
      dayAll.set(day, (dayAll.get(day) || 0) + 1);
      if (!k) continue;
      let o = songs.get(k);
      if (!o) {
        const v = g.info(k);
        o = { id: songs.size, title: v.n, artist: v.a === 'Release' ? '' : v.a, first: p.t, on: src, basic: p.p === 'B', last: p.t, n: [0, 0, 0, 0], ms: 0, y: {}, time: {}, cover: { t: '', s: '', v: '' }, q: new Set() };
        songs.set(k, o); y.fresh++;
      }
      // 封面線索：t＝官方音源影片、s＝Spotify 歌曲、v＝其他影片
      const c = o.cover;
      // 用最近一次的 ID：舊版本常被下架，播放器會顯示錯誤頁
      if (p.p === 'S') { const m = /^spotify:track:([A-Za-z0-9]{22})$/.exec(p.id); if (m) c.s = m[1]; }
      else if (p.p !== 'B' && p.p !== 'A' && /^[\w-]{11}$/.test(p.id)) { if (isTopic(p.a)) c.t = c.t || p.id; else c.v = c.v || p.id; }
      o.q.add(norm(p.n) + SEP + norm(artistOf(p)));
      o.last = p.t; o.n[i]++; o.ms += p.ms; (o.time[yr] = o.time[yr] || [0, 0, 0, 0])[i] += p.ms; (o.y[yr] = o.y[yr] || [0, 0, 0, 0])[i]++;
      const ds = day + '|' + o.id; daySong.set(ds, (daySong.get(ds) || 0) + 1);
    }
    for (const [day, n] of dayAll) { const y = years[new Date(day).getFullYear()]; if (!y.top || n > y.top.n) y.top = { day, n }; }
    for (const [ds, n] of daySong) { const [day, id] = ds.split('|').map(Number), y = years[new Date(day).getFullYear()]; if (!y.loop || n > y.loop.n) y.loop = { day, id, n }; }
    const list = [...songs.values()];
    for (const o of list) o.q = [...o.q].join(SEP) + SEP + norm(o.title) + SEP + norm(o.artist);
    return { songs: list, years, sources, total: plays.length };
  }

  // 往年今日：找最接近 now 的週年日（去年、今年、明年的 now 對照），回傳相差天數與第幾週年
  function anniversary(first, now) {
    const f = new Date(first), d = new Date(now), y = d.getFullYear(), today = new Date(y, d.getMonth(), d.getDate());
    let best = null;
    for (const k of [-1, 0, 1]) {
      const ago = y + k - f.getFullYear(), off = Math.abs(Math.round((new Date(y + k, f.getMonth(), f.getDate()) - today) / 864e5));
      if (ago > 0 && (!best || off < best.off)) best = { off, ago };
    }
    return best;
  }

  // 往年今日：當天沒有就放寬到前後三天，再沒有就取日期最接近的
  function onThisDay(songs, now) {
    const year = new Date(now).getFullYear();
    // 今年才第一次聽到的歌，只有剛好跨年前後三天才算「往年」
    const all = songs.map((s) => ({ s, a: anniversary(s.first, now) })).filter((r) => r.a && (r.a.off <= 3 || new Date(r.s.first).getFullYear() < year));
    const off = all.reduce((least, r) => Math.min(least, r.a.off), Infinity);
    const kind = off === 0 ? 'day' : off <= 3 ? 'near' : all.length ? 'closest' : 'none';
    const limit = kind === 'near' ? 3 : off;
    const plays = (r) => r.s.n.reduce((total, n) => total + n, 0);
    return { kind, list: all.filter((r) => r.a.off <= limit).sort((a, b) => plays(b) - plays(a)).slice(0, 12) };
  }

  // 點開歌曲時嵌入的官方播放器。ID 來自匯出檔，格式不對就不嵌
  function embed(cover, autoplay) {
    const youtube = [cover.t, cover.v].find((id) => /^[\w-]{11}$/.test(id));
    const spotify = /^[A-Za-z0-9]{22}$/.test(cover.s) ? { src: `https://open.spotify.com/embed/track/${cover.s}`, height: 152 } : null;
    // enablejsapi：播不了的時候播放器才會回報，可以換成 Spotify
    if (youtube) return { src: `https://www.youtube-nocookie.com/embed/${youtube}?playsinline=1&enablejsapi=1${autoplay ? '&autoplay=1' : ''}`, height: 200, canAutoplay: true, fallback: spotify };
    return spotify;
  }

  // App 內建瀏覽器沒辦法儲存圖片；Barcelona 是 Threads，「; wv)」是 Android 的內嵌網頁
  function inApp(ua) { return /\bLine\//i.test(ua) ? 'line' : /Instagram|Barcelona|FBAN|FBAV|FB_IAB|MicroMessenger|; wv\)/.test(ua) ? 'other' : null; }

  root.Core = { inApp, embed, onThisDay, anniversary, norm, fold, variant, kindOf, sniff, parse, parseDate, dedupe, build, MIN_MS };
})(typeof self !== 'undefined' ? self : globalThis);
