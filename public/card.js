/* 把車票和年度回顧畫成 9:16 的 PNG（1080×1920）。重點都放在限時動態不會被介面擋到的範圍。 */
(function (root) {
  const F = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', INK = '#1b1512', O = '#f36c21', RED = '#c23a12', MUTE = '#665b54', W = 1080, H = 1920;
  function lines(c, text, w, max) {
    const seg = root.Intl && Intl.Segmenter ? [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)].map((s) => s.segment) : [...text];
    const out = []; let cur = '';
    const put = (s) => { if (c.measureText(cur + s).width <= w) { cur += s; return; } if (c.measureText(s).width > w) { for (const ch of s) { if (c.measureText(cur + ch).width > w) { out.push(cur); cur = ''; } cur += ch; } return; } if (cur) out.push(cur); cur = s.trimStart(); };
    seg.forEach(put); if (cur) out.push(cur);
    if (out.length > max) { out.length = max; let l = out[max - 1]; while (l && c.measureText(l + '…').width > w) l = l.slice(0, -1); out[max - 1] = l + '…'; }
    return out;
  }
  function canvas() { const e = document.createElement('canvas'); e.width = W; e.height = H; const c = e.getContext('2d'); c.fillStyle = O; c.fillRect(0, 0, W, H); return [e, c]; }
  const text = (c, s, x, y, size, weight = 700, color = INK, align = 'left') => { c.font = `${weight} ${size}px ${F}`; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y); };
  const one = (c, s, x, y, w, size, weight, color) => { c.font = `${weight} ${size}px ${F}`; text(c, lines(c, s, w, 1)[0] || '', x, y, size, weight, color); };
  const toBlob = (e) => new Promise((ok, no) => e.toBlob((b) => (b ? ok(b) : no(new Error('png'))), 'image/png'));
  function cover(c, a, x, y, s, r) {
    c.save(); c.beginPath(); c.roundRect(x, y, s, s, r); c.clip();
    if (a.bitmap) { const b = a.bitmap, m = Math.min(b.width, b.height); c.imageSmoothingQuality = 'high'; c.drawImage(b, (b.width - m) / 2, (b.height - m) / 2, m, m, x, y, s, s); }
    else { c.fillStyle = a.color; c.fillRect(x, y, s, s); text(c, a.letter, x + s / 2, y + s * 0.68, s * 0.5, 900, '#fff', 'center'); }
    c.restore();
  }

  function stamp(c, x, y, r, date, on) {
    c.save(); c.translate(x, y); c.rotate(-0.21); c.globalAlpha = 0.88; c.strokeStyle = '#17539b'; c.setLineDash([]); c.lineWidth = 6; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r - 12, 0, 7); c.stroke();
    text(c, '初聽', 0, -r * 0.18, r * 0.42, 900, '#17539b', 'center'); text(c, date, 0, r * 0.2, r * 0.3, 800, '#17539b', 'center'); text(c, on.replace('YouTube Music', 'YT Music'), 0, r * 0.5, r * 0.19, 700, '#17539b', 'center'); c.restore();
  }
  function scene(c, y) { // 底部的海線列車
    c.fillStyle = '#d94f17'; c.beginPath(); c.moveTo(0, y + 90); for (const [a, b] of [[150, 10], [290, 80], [470, -20], [660, 85], [820, 20], [1080, 95], [1080, H], [0, H]]) c.lineTo(a, y + b); c.fill();
    c.fillStyle = '#17539b'; c.fillRect(0, y + 110, W, 100); c.fillStyle = INK; c.fillRect(0, y + 178, W, H);
    for (const x of [-60, 210, 480]) { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y + 72, 258, 92, 10); c.fill(); c.fillStyle = '#17539b'; c.fillRect(x, y + 124, 258, 16); c.fillStyle = '#ffd24a'; for (const k of [18, 74, 146, 202]) c.fillRect(x + k, y + 88, 40, 28); c.fillStyle = INK; for (const k of [46, 78, 182, 214]) { c.beginPath(); c.arc(x + k, y + 168, 11, 0, 7); c.fill(); } }
  }

  root.Card = {
    ticket(t) {
      const [e, c] = canvas(); scene(c, 1700); const X = 90, TW = 900, pad = 65, inner = TW - pad * 2, art = t.art ? 560 : 0, maxLines = art ? 2 : 4;
      let size = art ? 74 : 88, ls;
      for (; ; size -= 4) { c.font = `900 ${size}px ${F}`; ls = lines(c, t.title, inner, 9); if (ls.length <= maxLines || size <= 52) break; }
      ls = lines(c, t.title, inner, maxLines);
      const top = 115 + (art ? art + 30 : 0), cut = top + ls.length * size * 1.22 + 105, TH = cut + 290, Y = Math.max(290, Math.round((H - TH) / 2) - 70);
      text(c, '第一次聽到', X, Y - 45, 58, 900);
      c.fillStyle = '#fff'; c.beginPath(); c.roundRect(X, Y, TW, TH, 32); c.fill();
      c.fillStyle = O; for (const x of [X, X + TW]) { c.beginPath(); c.arc(x, Y + cut, 34, 0, 7); c.fill(); }
      c.strokeStyle = '#cfc5be'; c.lineWidth = 4; c.setLineDash([16, 14]); c.beginPath(); c.moveTo(X + 60, Y + cut); c.lineTo(X + TW - 60, Y + cut); c.stroke();
      text(c, `${t.on}`, X + pad, Y + 78, 34, 500, MUTE);
      if (art) cover(c, t.art, X + pad, Y + 110, art, 18);
      let y = Y + top + size; for (const l of ls) { text(c, l, X + pad, y, size, 900); y += size * 1.22; }
      one(c, t.artist, X + pad, Y + cut - 45, inner, 38, 500, INK);
      text(c, t.date, X + pad, Y + cut + 122, 96, 900, RED);
      text(c, t.time, X + pad, Y + cut + 185, 40, 700);
      text(c, t.count, X + pad, Y + cut + 245, 34, 500, MUTE);
      stamp(c, X + TW - 165, Y + cut + 140, 104, t.date.slice(2), t.on);
      text(c, t.days, X, Y + TH + 80, 38, 700); text(c, '初聽', X + TW, Y + TH + 80, 48, 900, INK, 'right');
      return toBlob(e);
    },
    year(r) {
      const [e, c] = canvas(), X = 90, TW = 900, Y = 800, row = 146, TH = 100 + r.songs.length * row + 6;
      scene(c, 1738);
      text(c, `${r.year} 年度回顧`, X, 290, 58, 900);
      let s = 190; do { c.font = `900 ${s}px ${F}`; s -= 10; } while (c.measureText(r.total).width > TW - 210); text(c, r.total, X - 6, 470, s + 10, 900);
      const w = c.measureText(r.total).width; text(c, '次播放', X + w + 18, 466, 44, 700);
      c.fillStyle = '#14284b'; c.beginPath(); c.roundRect(X, 540, TW, 210, 32); c.fill();
      text(c, '最常聽歌的時段', X + 55, 608, 34, 500, '#fff'); text(c, r.ride, X + 55, 675, 62, 900, '#ffd24a'); text(c, r.rideNote, X + 55, 722, 30, 500, '#fff');
      c.fillStyle = '#fff'; c.beginPath(); c.roundRect(X, Y, TW, TH, 32); c.fill();
      text(c, '最常聽的歌曲', X + 55, Y + 70, 36, 700, MUTE);
      r.songs.forEach((g, i) => {
        const y = Y + 98 + i * row, x = X + 260, wd = X + TW - 45 - x;
        text(c, String(i + 1), X + 55, y + 78, 50, 900, RED); cover(c, g.art, X + 115, y, 120, 12);
        one(c, g.title, x, y + 56, wd, 41, 800, INK); one(c, g.artist, x, y + 100, wd, 30, 500, MUTE);
      });
      text(c, r.fresh, X, Y + TH + 66, 38, 700); text(c, '初聽', X + TW, Y + TH + 66, 48, 900, INK, 'right');
      return toBlob(e);
    },
  };
})(self);
