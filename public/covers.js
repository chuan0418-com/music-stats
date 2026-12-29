/* 專輯封面。只送出歌曲或影片 ID，而且只抓捲到畫面上的歌。範例資料不連線。 */
(function (root) {
  'use strict';
  const urls = new Map(); let on = false, running = 0; const queue = [];
  const limit = (fn) => new Promise((ok, no) => { queue.push(() => fn().then(ok, no).finally(() => { running--; next(); })); next(); });
  const next = () => { while (running < 4 && queue.length) { running++; queue.shift()(); } };
  const thumb = (id, size) => `https://i.ytimg.com/vi/${id}/${size}.jpg`;
  const OK_HOST = /^https:\/\/([\w-]+\.spotifycdn\.com|i\.scdn\.co)\//;

  // Spotify 的公開 oEmbed 端點，不需要登入或金鑰
  async function spotify(id) {
    const r = await fetch('https://open.spotify.com/oembed?url=spotify:track:' + id, { credentials: 'omit' });
    if (!r.ok) throw new Error(r.status);
    const u = (await r.json()).thumbnail_url || '';
    if (!OK_HOST.test(u)) throw new Error('host');
    return u;
  }
  // 官方音源（Topic）的縮圖正中央就是封面，不必多查一次；其次 Spotify；最後才用影片縮圖
  function find(s) {
    if (!on) return Promise.resolve(null);
    if (!urls.has(s.id)) {
      const c = s.cover, vid = c.v ? { small: thumb(c.v, 'mqdefault'), big: thumb(c.v, 'maxresdefault') } : null;
      urls.set(s.id, c.t ? Promise.resolve({ small: thumb(c.t, 'mqdefault'), big: thumb(c.t, 'maxresdefault') })
        : c.s ? limit(() => spotify(c.s)).then((u) => ({ small: u, big: u.replace('ab67616d00001e02', 'ab67616d0000b273') })).catch(() => vid)
          : Promise.resolve(vid));
    }
    return urls.get(s.id);
  }

  const COLORS = ['#17539b', '#c23a12', '#2f6b4f', '#7a3b69', '#8a6a12', '#3d4a5c'];
  const color = (s) => COLORS[[...s.title].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7) % COLORS.length];
  const art = (s) => { const n = [...s.title].reduce((a, c) => (a * 17 + c.codePointAt(0)) >>> 0, 3), c = color(s), x = 15 + (n % 70), y = 15 + ((n >> 5) % 70); return `radial-gradient(circle at ${x}% ${y}%, #fff3 0 ${22 + (n % 14)}%, #0000 0), radial-gradient(circle at ${100 - x}% ${100 - y}%, #0003 0 ${30 + (n % 12)}%, #0000 0), ${c}`; };
  const letter = (s) => (/[\p{L}\p{N}]/u.exec(s.title) || ['♪'])[0].toUpperCase();

  const seen = 'IntersectionObserver' in root ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); e.target.load(); } }, { rootMargin: '200px' }) : null;
  function tile(s, cls) {
    const box = document.createElement('span'); box.className = 'cov ' + (cls || ''); box.setAttribute('aria-hidden', 'true');
    box.style.background = art(s); box.textContent = letter(s);
    box.load = async () => {
      const u = await find(s).catch(() => null); if (!u) return;
      const img = new Image(); img.alt = ''; img.referrerPolicy = 'no-referrer';
      img.onload = () => { if (img.naturalWidth > 120) box.replaceChildren(img); }; // 120px 是 YouTube 的「找不到」灰圖
      img.src = cls === 'lg' && !/ytimg/.test(u.big) ? u.big : u.small;
    };
    if (on) { if (seen) seen.observe(box); else box.load(); }
    return box;
  }
  // 分享圖用：回傳可以直接畫的方形來源
  async function bitmap(s) {
    const u = await find(s).catch(() => null);
    for (const src of u ? [u.big, u.small] : []) {
      try { const r = await fetch(src, { credentials: 'omit' }); if (!r.ok) continue; const b = await createImageBitmap(await r.blob()); if (b.width > 120) return b; } catch { /* 換下一個來源 */ }
    }
    return null;
  }
  root.Covers = { set: (v) => { on = v; urls.clear(); }, get on() { return on; }, tile, bitmap, color, letter };
})(self);
