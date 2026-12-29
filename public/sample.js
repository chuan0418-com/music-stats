/* 範例資料：歌名與歌手都是虛構的，用固定亂數產生 */
(function (root) {
  const SONGS = [
    ['末班車還沒來', '晚風便利店', 210], ['雨停之前', '晚風便利店', 188], ['把星期三還給我', '紙飛機俱樂部', 201], ['巷口第七盞燈', '林時雨', 243],
    ['海線慢車', '林時雨', 265], ['Paper Moon Radio', 'The Quiet Harbor', 224], ['Second Floor Window', 'The Quiet Harbor', 197], ['夏の終点', '水無瀬アオ', 232],
    ['青い自転車', '水無瀬アオ', 219], ['今天不想畢業', '頂樓加蓋', 236], ['考卷摺成船', '頂樓加蓋', 205], ['冰箱裡的月亮', '貓與罐頭', 178],
    ['慢慢說', '貓與罐頭', 214], ['Low Battery Love', 'Neon Pigeon', 192], ['颱風假', '紙飛機俱樂部', 226], ['台九線以東', '林時雨', 281],
  ];
  root.makeSample = function () {
    let x = 20211003; const rnd = () => ((x = (x * 48271) % 2147483647) / 2147483647);
    const plays = [], now = new Date(), y0 = now.getFullYear() - 3;
    SONGS.forEach(([n, a, len], i) => {
      const start = new Date(y0, 1 + Math.floor(i * 2.8), 1 + Math.floor(rnd() * 27), [22, 23, 0, 1, 16, 21][i % 6], Math.floor(rnd() * 60), 12).getTime();
      if (start > +now) return;
      const total = 25 + Math.floor(rnd() * 130);
      for (let j = 0; j < total; j++) {
        let t = j ? start + Math.pow(rnd(), 1.8) * (now - start) : start;
        if (j) { const d = new Date(t); d.setHours([22, 23, 0, 1, 21, 20, 13, 8][Math.floor(rnd() * 8)], Math.floor(rnd() * 60)); t = Math.max(start + 3e5, d.getTime()); }
        if (t > +now) continue;
        // 先在 YouTube 遇見，後來到 Spotify，再慢慢換到 YouTube Music
        const late = (t - new Date(y0, 0, 1)) / (now - new Date(y0, 0, 1));
        const p = !j && i % 3 === 0 ? 'Y' : rnd() < late * 0.8 ? 'M' : 'S';
        plays.push(p === 'S' ? { t, p, n, a, ms: len * 1000, id: 's' + i } : { t, p, n: p === 'Y' ? `${a}【${n}】Official Music Video` : n, a: p === 'Y' ? a : a + ' - Topic', ms: 0, id: 'sample' + p + i });
      }
    });
    return plays;
  };
})(self);
