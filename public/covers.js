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
  // 沒有封面時的佔位圖：像骨架屏的幾何色塊，依歌名決定配色、構圖和方向
  const SHAPES = [
    '<circle cx="62" cy="38" r="28"/><circle cx="62" cy="38" r="9"/><rect x="14" y="78" width="44" height="8" rx="4"/>',
    '<rect x="14" y="14" width="72" height="44" rx="6"/><rect x="14" y="66" width="56" height="8" rx="4"/><rect x="14" y="79" width="34" height="8" rx="4"/>',
    '<circle cx="34" cy="34" r="18"/><path d="M0 100 38 56l22 24 14-14 26 28v6z"/>',
    '<path d="M0 100V20a80 80 0 0 1 80 80z"/><path d="M0 100V56a44 44 0 0 1 44 44z"/>',
    '<rect x="14" y="14" width="33" height="33" rx="6"/><circle cx="69.5" cy="30.5" r="16.5"/><rect x="14" y="53" width="72" height="33" rx="16.5"/>',
    '<rect x="16" y="44" width="12" height="42" rx="6"/><rect x="35" y="18" width="12" height="68" rx="6"/><rect x="54" y="32" width="12" height="54" rx="6"/><rect x="73" y="56" width="12" height="30" rx="6"/>',
  ];
  function art(s) {
    const n = [...s.title].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="600" height="600"><path fill="${COLORS[n % 6]}" d="M0 0h100v100H0z"/><g fill="#fff" fill-opacity=".26" transform="rotate(${((n >>> 8) % 4) * 90} 50 50)">${SHAPES[(n >>> 16) % SHAPES.length]}</g></svg>`);
  }
  async function placeholder(s) { const img = new Image(); img.src = art(s); await img.decode(); return img; }

  const seen = 'IntersectionObserver' in root ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); e.target.load(); } }, { rootMargin: '200px' }) : null;
  function tile(s, cls) {
    const box = document.createElement('span'); box.className = 'cov ' + (cls || ''); box.setAttribute('aria-hidden', 'true');
    box.style.background = `url("${art(s)}") center / cover`;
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
  root.Covers = { set: (v) => { on = v; urls.clear(); }, get on() { return on; }, tile, bitmap, placeholder };
})(self);
